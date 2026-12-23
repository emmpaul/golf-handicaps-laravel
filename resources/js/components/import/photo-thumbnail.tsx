import { useState } from 'react';

/**
 * Miniature d'une photo de carte, dans un cadre de 56 × 42 px. Une photo
 * introuvable laisse le cadre vide, sans l'icône d'image brisée du navigateur
 * (spec scorecard-import « Miniature d'une photo introuvable »), et le reste
 * quand la liste est relue.
 */
export function PhotoThumbnail({ src }: { src: string }) {
    const [missing, setMissing] = useState(false);

    return (
        <div className="h-[42px] w-14 flex-none overflow-hidden rounded-6 bg-surface-2">
            <img
                src={src}
                alt=""
                hidden={missing}
                onError={() => setMissing(true)}
                className="size-full object-cover object-[50%_55%]"
            />
        </div>
    );
}
