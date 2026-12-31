import { useEffect, useId, useRef, useState } from 'react';
import { cardImageMetadata } from '../../features/preview/cardImageMetadata';
import { catalogCards } from '../../features/preview/cards';
import type { StudyCardId } from '../../features/learning/contracts';

export function CardViewer({ cardId, alt, inverted = false, lessonPresentation = false }: {
  cardId: StudyCardId; alt: string; inverted?: boolean; lessonPresentation?: boolean;
}) {
  const image = cardImageMetadata[cardId];
  const cardName = catalogCards.find(card => card.id === cardId)!.displayNamePtBR;
  const fallback = image.variants[0];
  const enlarged = image.variants[image.variants.length - 1];
  const srcSet = image.variants.map(variant => `${variant.src} ${variant.width}w`).join(', ');
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);
  const [enlargementMissing, setEnlargementMissing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const retrying = useRef(false);
  const dialogTitle = useId();
  useEffect(() => {
    if (missing && retrying.current) {
      retrying.current = false;
      if (document.activeElement === document.body) retry.current?.focus();
    }
  }, [missing]);
  return (
    <figure className="card-viewer">
      {missing ? <div className="asset-fallback">
        <div role="status">
          <p>A imagem de {cardName} está indisponível.</p>
          <p>Você pode continuar com seu baralho físico Waite–Smith.</p>
          <p><strong>Descrição da imagem:</strong> {alt}</p>
        </div>
        {lessonPresentation && <button ref={retry} type="button" onClick={() => {
          retrying.current = true;
          setMissing(false);
        }}>Tentar carregar a imagem</button>}
      </div> : <>
        <img src={fallback.src} srcSet={srcSet} sizes={lessonPresentation ? '(min-width: 720px) 180px, 148px' : '140px'}
          width={image.width} height={image.height} alt={alt} style={inverted ? { transform: 'rotate(180deg)' } : undefined}
          onError={() => setMissing(true)} onLoad={() => {
            if (retrying.current) {
              retrying.current = false;
              if (document.activeElement === document.body) trigger.current?.focus();
            }
          }} />
        <button ref={trigger} type="button" onClick={() => {
          setEnlargementMissing(false);
          setOpen(true);
          dialog.current?.showModal();
        }}>Ampliar carta</button>
        <dialog ref={dialog} aria-labelledby={dialogTitle}
          onClose={() => { setOpen(false); trigger.current?.focus(); }}>
           <h2 id={dialogTitle}>{cardName} — baralho autoral do Luna</h2>
           <button type="button" autoFocus onClick={() => dialog.current?.close()}>Fechar ampliação</button>
           <p className="card-viewer-credit">Baralho autoral do Luna, inspirado no Waite–Smith. As associações da aula são interpretações contextualizadas.</p>
           {open && enlargementMissing && <div className="asset-fallback" role="status">
             <p>Não foi possível ampliar a imagem.</p>
             <p><strong>Descrição da imagem:</strong> {alt}</p>
           </div>}
           {open && !enlargementMissing && <img src={enlarged.src} srcSet={srcSet}
             sizes={lessonPresentation ? '(max-width: 480px) 78vw, 360px' : '(max-width: 640px) 80vw, 580px'}
             width={image.width} height={image.height} alt={alt} style={inverted ? { transform: 'rotate(180deg)' } : undefined}
             onError={() => {
               if (lessonPresentation) setEnlargementMissing(true);
               else {
                 dialog.current?.close();
                 setMissing(true);
               }
            }} />}
        </dialog>
      </>}
    </figure>
  );
}
