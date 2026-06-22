import React, { useState, useEffect } from 'react';
import { fetchDriveFileBase64 } from '../lib/store';

export const AsyncDriveImg: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = (props) => {
  const [src, setSrc] = useState<string | undefined>(undefined);

  useEffect(() => {
    let isMounted = true;
    const loadImg = async () => {
      const originalSrc = props.src;
      if (originalSrc && originalSrc.includes("drive.google.com/uc?id=")) {
        try {
          const fileId = new URL(originalSrc).searchParams.get("id");
          if (fileId) {
            const b64 = await fetchDriveFileBase64(fileId);
            if (b64 && isMounted) {
              setSrc(b64);
              return;
            }
          }
        } catch (e) {}
      }
      if (isMounted) {
        setSrc(originalSrc);
      }
    };
    loadImg();
    return () => {
      isMounted = false;
    };
  }, [props.src]);

  return <img {...props} src={src || props.src} />;
};
