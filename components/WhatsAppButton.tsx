import { Icon } from "@/components/AdminUI";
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
      <Icon name="chat" className="w-5 h-5" />
      <span className="text-sm">Chat with us</span>
    </a>
  );
}