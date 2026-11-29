import { ContactForm } from "./ContactForm";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <div className="container narrow">
      <h1>Contact me</h1>
      <p className="muted">Questions, opportunities, or just saying hi. I&apos;ll get back to you by email.</p>
      <ContactForm />
    </div>
  );
}
