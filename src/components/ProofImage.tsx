import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

/**
 * Resolves a social-proof reference to a viewable URL.
 * Legacy entries store an absolute URL; new entries store the private
 * storage path in the `social-proofs` bucket, which requires an authorized download.
 */
export function useProofUrl(ref: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!ref) {
      setUrl(null);
      return;
    }
    if (/^https?:\/\//i.test(ref)) {
      setUrl(ref);
      return;
    }
    let objectUrl: string | null = null;
    void supabase.storage
      .from("social-proofs")
      .download(ref)
      .then(({ data, error }) => {
        if (cancelled || error || !data) {
          if (!cancelled) setUrl(null);
          return;
        }
        objectUrl = URL.createObjectURL(data);
        if (!cancelled) setUrl(objectUrl);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ref]);

  return url;
}

interface ProofImageProps {
  proofRef: string;
  alt: string;
  className?: string;
}

export function ProofImage({ proofRef, alt, className }: ProofImageProps) {
  const url = useProofUrl(proofRef);
  if (!url) {
    return <div className={`bg-muted animate-pulse ${className ?? ""}`} />;
  }
  return (
    <motion.img
      src={url}
      alt={alt}
      className={`${className ?? ""} shadow-[0_0_10px_hsl(var(--primary)/0.1)]`}
      loading="lazy"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    />
  );
}
