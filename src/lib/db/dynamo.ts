import { DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Booking, Pic, Post } from "../types";
import { type Database, SlotTakenError, lockKeys, overlaps } from "./types";

// Single-table layout (pk / sk):
//   DOC      / settings | resume | availability
//   POST     / <id>
//   PIC      / <id>
//   BOOKING  / <startISO>#<id>
//   SLOT     / <15-minute ISO start>   (lock rows that make visitor bookings atomic)

const TableName = process.env.TABLE_NAME!;
const client = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

async function queryAll<T>(pk: string, range?: { from: string; to: string }): Promise<T[]> {
  const items: T[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const res = await client.send(
      new QueryCommand({
        TableName,
        KeyConditionExpression: range ? "pk = :pk AND sk BETWEEN :from AND :to" : "pk = :pk",
        ExpressionAttributeValues: range
          ? { ":pk": pk, ":from": range.from, ":to": range.to }
          : { ":pk": pk },
        ExclusiveStartKey,
      }),
    );
    for (const it of res.Items ?? []) {
      const { pk: _pk, sk: _sk, ...rest } = it;
      items.push(rest as T);
    }
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

export const dynamoDb: Database = {
  async getDoc<T>(key: string) {
    const res = await client.send(new GetCommand({ TableName, Key: { pk: "DOC", sk: key } }));
    return (res.Item?.value as T) ?? null;
  },
  async putDoc(key, value) {
    await client.send(new PutCommand({ TableName, Item: { pk: "DOC", sk: key, value } }));
  },

  listPosts: () => queryAll<Post>("POST"),
  async getPost(id) {
    const res = await client.send(new GetCommand({ TableName, Key: { pk: "POST", sk: id } }));
    if (!res.Item) return null;
    const { pk: _pk, sk: _sk, ...post } = res.Item;
    return post as Post;
  },
  async putPost(post) {
    await client.send(new PutCommand({ TableName, Item: { pk: "POST", sk: post.id, ...post } }));
  },
  async deletePost(id) {
    await client.send(new DeleteCommand({ TableName, Key: { pk: "POST", sk: id } }));
  },

  listPics: () => queryAll<Pic>("PIC"),
  async putPic(pic) {
    await client.send(new PutCommand({ TableName, Item: { pk: "PIC", sk: pic.id, ...pic } }));
  },
  async deletePic(id) {
    await client.send(new DeleteCommand({ TableName, Key: { pk: "PIC", sk: id } }));
  },

  async listBookings(fromISO, toISO) {
    // sk is "<startISO>#<id>"; dropping the trailing Z from the upper bound excludes starts == toISO.
    return queryAll<Booking>("BOOKING", { from: fromISO, to: toISO.replace(/Z$/, "") });
  },
  async createBooking(booking, exclusive) {
    const item = { pk: "BOOKING", sk: `${booking.start}#${booking.id}`, ...booking };
    if (!exclusive) {
      await client.send(new PutCommand({ TableName, Item: item }));
      return;
    }
    // Owner blocks don't take slot locks, so check them (and any long bookings) by query first.
    const dayBefore = new Date(Date.parse(booking.start) - 86_400_000).toISOString();
    const nearby = await dynamoDb.listBookings(dayBefore, booking.end);
    if (nearby.some((b) => overlaps(b, booking))) throw new SlotTakenError();
    try {
      await client.send(
        new TransactWriteCommand({
          TransactItems: [
            { Put: { TableName, Item: item } },
            ...lockKeys(booking).map((sk) => ({
              Put: {
                TableName,
                Item: { pk: "SLOT", sk, bookingId: booking.id },
                ConditionExpression: "attribute_not_exists(pk)",
              },
            })),
          ],
        }),
      );
    } catch (err) {
      if (err instanceof TransactionCanceledException) throw new SlotTakenError();
      throw err;
    }
  },
  async deleteBooking(booking) {
    const deletes = [
      { Delete: { TableName, Key: { pk: "BOOKING", sk: `${booking.start}#${booking.id}` } } },
      ...(booking.kind === "booking"
        ? lockKeys(booking).map((sk) => ({ Delete: { TableName, Key: { pk: "SLOT", sk } } }))
        : []),
    ];
    await client.send(new TransactWriteCommand({ TransactItems: deletes }));
  },
};
