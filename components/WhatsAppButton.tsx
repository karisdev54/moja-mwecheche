<<<<<<< HEAD
import { Icon } from "@/components/AdminUI";
=======
>>>>>>> 3a45710 (making very good progress so far)
import { whatsappLink } from "@/lib/site";

export default function WhatsAppButton({ message }: { message?: string }) {
  const href = whatsappLink(message);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed z-40 right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] inline-flex items-center gap-2 rounded-full px-4 h-12 text-white font-bold shadow-xl active:scale-95 transition-transform"
      style={{ background: "#16a34a" }}
    >
<<<<<<< HEAD
      <Icon name="chat" className="w-5 h-5" />
=======
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      </svg>
>>>>>>> 3a45710 (making very good progress so far)
      <span className="text-sm">Chat with us</span>
    </a>
  );
}