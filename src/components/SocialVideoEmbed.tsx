import { useState } from "react";
import { motion } from "framer-motion";
import { Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { urlExternaSegura } from "@/lib/urlSegura";

interface Props {
  url: string;
  className?: string;
}

type EmbedInfo = { type: "youtube" | "instagram" | "tiktok" | "direct" | "link"; embedUrl: string };

const ehHost = (hostname: string, dominio: string) =>
  hostname === dominio || hostname.endsWith(`.${dominio}`);

function getEmbedInfo(url: string): EmbedInfo | null {
  const seguro = urlExternaSegura(url);
  if (!seguro) return null;
  const u = new URL(seguro);
  const host = u.hostname.toLowerCase();

  if (ehHost(host, "youtube.com") || host === "youtu.be") {
    const videoId = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") || "";
    if (/^[\w-]{6,20}$/.test(videoId)) {
      return { type: "youtube", embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1` };
    }
  }
  if (ehHost(host, "instagram.com")) {
    const match = u.pathname.match(/^\/(reel|p)\/([\w-]+)/);
    if (match) {
      return { type: "instagram", embedUrl: `https://www.instagram.com/${match[1]}/${match[2]}/embed` };
    }
  }
  if (ehHost(host, "tiktok.com")) {
    const match = u.pathname.match(/\/video\/(\d+)/);
    if (match) {
      return { type: "tiktok", embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}` };
    }
    // vm.tiktok.com short links — open externally, never framed
    return { type: "link", embedUrl: seguro };
  }
  if (/\.(mp4|webm|mov|ogg)$/i.test(u.pathname) || u.pathname.startsWith("/storage/v1/object/")) {
    return { type: "direct", embedUrl: seguro };
  }
  return { type: "link", embedUrl: seguro };
}

export default function SocialVideoEmbed({ url, className = "" }: Props) {
  const [playing, setPlaying] = useState(false);
  const info = getEmbedInfo(url);

  if (!info) return null;

  if (info.type === "direct") {
    return (
      <motion.video
        src={info.embedUrl}
        controls
        autoPlay
        className={`w-full rounded-lg shadow-[0_0_10px_hsl(var(--primary)/0.1)] ${className}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      />
    );
  }

  if (!playing || info.type === "link") {
    return (
      <motion.div
        className={`relative aspect-video bg-secondary rounded-lg flex items-center justify-center cursor-pointer group shadow-[0_0_10px_hsl(var(--primary)/0.1)] ${className}`}
        onClick={() => {
          if (info.type === "link") window.open(info.embedUrl, "_blank", "noopener,noreferrer");
          else setPlaying(true);
        }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        whileHover={{ scale: 1.02 }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent rounded-lg" />
        <div className="z-10 flex flex-col items-center gap-2">
          <div className="h-14 w-14 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
            <Play className="h-6 w-6 text-primary-foreground ml-0.5" />
          </div>
          <span className="text-xs text-white/80 capitalize">{info.type === "link" ? "vídeo" : info.type}</span>
        </div>
        <a
          href={info.type === "link" ? info.embedUrl : urlExternaSegura(url) ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-2 right-2 z-10"
        >
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-white/70 hover:text-white text-xs">
            <ExternalLink className="h-3 w-3" /> Abrir
          </Button>
        </a>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`aspect-video rounded-lg overflow-hidden shadow-[0_0_10px_hsl(var(--primary)/0.1)] ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <iframe
        src={info.embedUrl}
        className="w-full h-full border-0"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        title="Video embed"
      />
    </motion.div>
  );
}

export { getEmbedInfo };
