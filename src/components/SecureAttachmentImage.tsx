import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { fetchAuthorizedBlobUrl } from '../lib/api';

export function SecureAttachmentImage({
  url,
  filename,
}: {
  url: string;
  filename: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    fetchAuthorizedBlobUrl(url)
      .then((objectUrl) => {
        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        createdUrl = objectUrl;
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [url]);

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-600">
        <ImageIcon className="w-4 h-4 text-slate-400 shrink-0" />
        <span className="truncate">{filename} (Preview unavailable)</span>
      </div>
    );
  }

  if (!blobUrl) {
    return (
      <div className="h-44 w-full rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <img
        src={blobUrl}
        alt={filename}
        referrerPolicy="no-referrer"
        className="max-h-72 w-full object-contain bg-slate-100"
      />
      <div className="px-3 py-2 border-t border-slate-200 text-xs text-slate-600 truncate">
        {filename}
      </div>
    </div>
  );
}
