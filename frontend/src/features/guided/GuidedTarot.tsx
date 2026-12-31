import { useEffect, useRef, useState } from 'react';
import { ContentShell } from '../../components/ContentShell/ContentShell';
import { CardViewer } from '../../components/CardViewer/CardViewer';
import { LumeGuide } from '../../components/LumeGuide/LumeGuide';
import { SingleChoiceStep } from '../learning/SingleChoiceStep';
import { StudyReading } from '../learning/StudyStep';
import { request } from '../learning/api';
import { isLesson } from '../learning/contracts';
import type { Lesson, SingleChoice, Study } from '../learning/contracts';
import { evaluateAttempt, guidedPath, loadPractice, PracticeChanged, questionCount } from './guidedApi';
import type { Choice, Practice, Result, Variant } from './guidedApi';
import { confirmProgress, editProgress, readProgress } from './guidedProgress';
import type { Draft, Progress } from './guidedProgress';
import './guided.css';

const observe = `${guidedPath}/observar`;
const interpret = `${guidedPath}/interpretar`;
const verification = `${interpret}/verificacao`;
const reading = `${guidedPath}/ler-em-contexto`;
const readingVerification = `${reading}/verificacao`;
const combine = `${guidedPath}/combinar-cartas`;
const tarot = '/preview/taro';
const catalog = `${tarot}/cartas-e-fundamentos`;
const pause = 'Pausar e voltar depois';
const lessonId = 'first-steps-image';
const stepId = '06-mostre-a-ligacao-nao-so-o-significado';

export function GuidedEntry() {
  const [availability, setAvailability] = useState<'loading' | 'enabled' | 'disabled' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let controller: AbortController | undefined;
    function check() {
      if (controller) return;
      const requestController = new AbortController();
      controller = requestController;
      void loadPractice(requestController.signal).then(practice => {
        if (!requestController.signal.aborted) setAvailability(practice.enabled ? 'enabled' : 'disabled');
      }).catch(() => {
        if (!requestController.signal.aborted) setAvailability('error');
      }).finally(() => { controller = undefined; });
    }
    check();
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, [retry]);
  return <section className="directory-option" aria-labelledby="guided-entry-title">
    <h2 id="guided-entry-title">Percurso guiado</h2>
    {availability === 'loading' && <p role="status">Verificando disponibilidade do percurso…</p>}
    {availability === 'enabled' && <>
      <p>Comece por Observar e pratique com uma carta diferente da usada no ensino.</p>
      <a className="lp-inline-action" href={guidedPath}>Abrir percurso guiado</a>
    </>}
    {availability === 'disabled' && <p role="status">Percurso desativado no momento.</p>}
    {availability === 'error' && <>
      <p role="status">Não foi possível verificar o percurso.</p>
      <button type="button" onClick={() => { setAvailability('loading'); setRetry(value => value + 1); }}>Tentar novamente</button>
    </>}
  </section>;
}

function Scene({ variant, named = false }: {variant: Pick<Variant, 'id' | 'title' | 'alt' | 'description'>; named?: boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const image = `/assets/tarot/optimized/${variant.id}-640.webp`;
  return <div className="guided-scene">
    <img src={image} alt={variant.alt} />
     <button ref={trigger} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
       {named ? `Ampliar: ${variant.title} · Ler descrição` : 'Ampliar carta · Ler descrição'}
     </button>
    <dialog ref={dialog} aria-label={`Carta e descrição: ${variant.title}`} onClose={() => trigger.current?.focus()}>
      <h2>{variant.title}</h2>
      <img src={image} alt={variant.alt} />
      <p>{variant.description}</p>
        <button autoFocus onClick={() => dialog.current?.close()}>{named || variant.id === 'major-00-fool' ? 'Fechar ampliação' : 'Voltar à pergunta'}</button>
    </dialog>
  </div>;
}

function AttemptCards({ variant }: { variant: Variant }) {
  const card = variant.secondCard;
  if (!card) return <Scene variant={variant} />;
  return <div className="guided-pair">
    <section><h2>1ª carta — {variant.alt}</h2><Scene variant={{ ...variant, title: variant.alt }} named /></section>
    <section><h2>2ª carta — {card.title}</h2><Scene variant={{ ...card, alt: card.title }} named /></section>
  </div>;
}

function usePracticeLesson(id: string) {
  const [lesson, setLesson] = useState<Lesson>();
  const [failed, setFailed] = useState(false);
  const [load, setLoad] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void request(`/lessons/${id}`, (data): data is Lesson => isLesson(data, id), controller.signal).then(setLesson).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [id, load]);
  return { lesson, failed, retry: () => { setFailed(false); setLesson(undefined); setLoad(load + 1); } };
}

function InterpretPractice() {
  const { lesson, failed, retry } = usePracticeLesson(lessonId);
  const step = lesson?.steps.find((item): item is SingleChoice => item.id === stepId && item.type === 'single-choice');
  if (!lesson && !failed) return <p role="status">Abrindo a prática de Interpretar…</p>;
  if (!step || !lesson) return <>
    <p role="alert">Não foi possível abrir a prática.</p>
    <button onClick={retry}>Tentar carregar novamente</button>
  </>;
  return <>
    <p className="guided-kicker">Primeira prática apoiada</p>
    <h2>{step.title}</h2>
    {step.paragraphs?.map(text => <p key={text}>{text}</p>)}
    <details><summary>Consultar carta e pista</summary>
      <CardViewer cardId="major-00-fool" alt="O Louco, carta do baralho Luna." />
      <p>A figura carrega uma pequena trouxa presa à ponta do bastão.</p>
    </details>
    <SingleChoiceStep lessonId={lessonId} version={lesson.contentVersion} step={step}
      continueLabel="Voltar ao mapa do percurso" onNext={() => window.location.assign(guidedPath)} />
  </>;
}

function ReadingPractice() {
  const { lesson, failed, retry } = usePracticeLesson('first-steps-reading');
  const step = lesson?.steps.find((item): item is Study => item.id === '07-faca-uma-leitura-sua-do-comeco-ao-fim' && item.type === 'study');
  if (!lesson && !failed) return <p role="status">Abrindo a prática de Ler em contexto…</p>;
  if (!step || step.cardMode !== 'visible' || step.cardId !== 'major-00-fool' || !step.imageAlt) return <>
    <p role="alert">Não foi possível abrir a prática.</p>
    <button onClick={retry}>Tentar carregar novamente</button>
  </>;
  return <>
    <h2>{step.title}</h2>
    <p>Use O Louco, na tela, para esta leitura. Não é preciso sortear uma carta.</p>
    <Scene variant={{ id: step.cardId, title: 'O Louco', alt: 'O Louco', description: step.imageAlt }} />
    <StudyReading step={step} />
    <a className="guided-action primary" href={guidedPath}>Voltar ao mapa do percurso</a>
  </>;
}

function CombinePractice() {
  return <>
    <p>Quero aprender a cozinhar, mas fico adiando porque ainda não me considero boa. Como posso começar?</p>
    <div className="guided-pair">
      <section>
        <h2>O Louco — O passo perto da borda</h2>
        <Scene named variant={{ id: 'major-00-fool', title: 'O Louco', alt: 'O Louco', description: 'Uma figura dá um passo perto da borda de um penhasco. Segura uma rosa branca e carrega um bastão com uma trouxa presa à ponta. Um cachorro está junto à sua perna; ao fundo há montanhas.' }} />
        <p>O passo pode sugerir um começo pequeno. Pense num preparo como experiência: algo que você pode tentar antes de se sentir pronta.</p>
      </section>
      <section>
        <h2>O Mago — Os objetos sobre a mesa</h2>
        <Scene named variant={{ id: 'major-01-magician', title: 'O Mago', alt: 'O Mago', description: 'Uma figura ergue um bastão com uma mão e aponta para baixo com a outra. À sua frente, sobre uma mesa, há uma taça, um disco com uma estrela, uma espada e um bastão. Acima da cabeça da figura há um símbolo de infinito.' }} />
        <p>Os objetos reunidos podem lembrar os recursos que você já tem. Escolha um utensílio disponível e uma técnica que esse utensílio permita praticar. Use isso para decidir qual preparo vale experimentar.</p>
      </section>
    </div>
    <h2>Experimente</h2>
    <p>Imagine uma receita de poucas etapas. Que utensílio você já tem? O que poderia praticar com ele? Junte as duas pistas numa proposta de preparo que você faria hoje. Você pode responder só para si, sem escrever.</p>
    <details><summary>Ver um exemplo de síntese</summary>
      <p>O passo de O Louco me sugere experimentar um preparo pequeno. A mesa de O Mago me faz olhar para o que já tenho: há uma frigideira na cozinha e posso praticar o controle do fogo. Então eu faria uma porção de ovos mexidos para experimentar o fogo baixo e observar como muda a textura. Sem olhar para os utensílios e para o que quero praticar, eu ainda pensaria num preparo pequeno, mas poderia escolher outro.</p>
    </details>
    <details><summary>Abrir autoconferência</summary>
      <p>O passo ajudou a definir um teste pequeno?</p>
      <p>Que utensílio e que técnica guiaram a escolha da receita?</p>
      <p>Se você tirasse O Mago da leitura, qual parte da escolha perderia apoio? O que O Louco ainda sugeriria?</p>
    </details>
    <a className="guided-action primary" href={guidedPath}>Voltar ao mapa do percurso</a>
  </>;
}

const fullReadingMessage = 'Na próxima prática, você pode experimentar esse caminho com uma pergunta sua ou usar a situação sugerida.';
const readingFeedback = [
  'Nas duas perguntas, reveja o que a situação pede e qual detalhe da carta poderia ajudar. A devolutiva de cada escolha mostra onde a ligação ficou faltando.',
  'Em uma pergunta, sua escolha ligou a pista à dúvida. Na outra, veja na devolutiva o que ficou sem resposta ou sem ligação com a carta.',
];
const fullCombineMessage = 'Na próxima prática, experimente juntar duas pistas numa resposta sua.';

function combineResultMessage(result: Result) {
  if (result.total === 2) return 'Você reconheceu o que cada carta acrescenta ao mesmo ensaio.';
  if (result.total === 0) return 'Reveja como a segunda pista muda o ensaio e o que a primeira ainda sustenta sozinha. As devolutivas mostram onde a ligação ficou faltando.';
  return result.items[0].correct
    ? 'Você escolheu uma leitura que usa as duas cartas. Na segunda escolha, reveja qual parte do ensaio veio da carta retirada e qual continua apoiada pela primeira.'
    : 'Você reconheceu o que perde apoio sem a segunda carta. Na primeira escolha, reveja como essa pista poderia mudar o próprio ensaio.';
}

export function GuidedTarot({ path }: {path: string}) {
  const [practice, setPractice] = useState<Practice>();
  const [progress, setProgress] = useState<Progress>();
  const [contextProgress, setContextProgress] = useState<Progress>();
  const [combineProgress, setCombineProgress] = useState<Progress>();
  const [mayVerify, setMayVerify] = useState(false);
  const [chooseScene, setChooseScene] = useState(false);
  const [newVariantId, setNewVariantId] = useState<string>();
  const [obsoleteDraftId, setObsoleteDraftId] = useState<string>();
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [retrySubmission, setRetrySubmission] = useState(false);
  const [milestoneId, setMilestoneId] = useState<string>();
  const [retrySave, setRetrySave] = useState<(() => void)>();
  const [unsavedChoice, setUnsavedChoice] = useState<Choice>();
  const working = useRef(false);
  const refreshEpoch = useRef(0);
  const activePractice = useRef<Practice>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const questionHeading = useRef<HTMLLegendElement>(null);
  const errorNotice = useRef<HTMLParagraphElement>(null);
  const onMap = path === guidedPath;
  const onInterpret = path === interpret;
  const onCombineVerification = path === readingVerification;
  const onVerification = path === verification || onCombineVerification;
  const onReading = path === reading;
  const onCombine = path === combine;
  const mayReadDisabled = onMap || onReading || onCombine;
  const transition = onCombineVerification ? 'ler-em-contexto' : onVerification ? 'interpretar' : 'observar';
  const count = questionCount[transition];
  const nextPath = onCombineVerification ? combine : onVerification ? reading : interpret;
  const nextLabel = onCombineVerification ? 'Começar Combinar cartas' : onVerification ? 'Começar Ler em contexto' : 'Começar Interpretar';
  const prerequisite = onCombineVerification ? 'Ler em contexto' : 'Interpretar';
  const prerequisitePath = onCombineVerification ? reading : interpret;
  const unit = onCombineVerification ? 'Item' : 'Pergunta';

  async function refresh(signal?: AbortSignal) {
    const epoch = ++refreshEpoch.current;
    try {
      const data = await loadPractice(signal, transition);
      if (signal?.aborted || epoch !== refreshEpoch.current) return;
      activePractice.current = data;
      setPractice(data);
      setLoadError('');
      if (!data.enabled && !mayReadDisabled) return;
      const saved = await readProgress(transition);
      const extra = mayReadDisabled ? await readProgress('interpretar') : undefined;
      const combined = onMap || onCombine ? await readProgress('ler-em-contexto') : undefined;
      const canVerify = onVerification ? (await readProgress(onCombineVerification ? 'interpretar' : 'observar')).unlocked : saved.unlocked;
      if (!signal?.aborted && epoch === refreshEpoch.current && !working.current) {
        setProgress(saved);
        setContextProgress(extra);
        setCombineProgress(combined);
        setMayVerify(canVerify);
      }
    } catch {
      if (!signal?.aborted && epoch === refreshEpoch.current) {
        activePractice.current = undefined;
        setLoadError('Não foi possível carregar o percurso ou ler seu progresso.');
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    function check() { if (!working.current) void refresh(controller.signal); }
    check();
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      controller.abort();
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  // Routes in the guided flow use document navigation.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(action: () => Promise<void>, submission = false) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setSubmitting(submission);
    setError('');
    setRetrySubmission(false);
    try { await action(); }
    finally { working.current = false; setBusy(false); setSubmitting(false); }
  }

  function change(update: Parameters<typeof editProgress>[2], choice?: Choice) {
    const revision = progress!.session.revision;
    const save = () => void act(async () => {
      try {
        const saved = await editProgress(transition, revision, update);
        setProgress(saved.progress);
        setRetrySave(undefined);
        setUnsavedChoice(undefined);
        if (!saved.applied) setError('Outra aba atualizou a prática. O registro mais recente foi restaurado.');
      } catch {
        setRetrySave(() => save);
        setUnsavedChoice(choice);
        setError('Não foi possível salvar. A mudança fica nesta aba até você tentar salvar novamente.');
      }
    });
    save();
  }

  function start(variant: Variant) {
    const draft: Draft = { id: crypto.randomUUID(), version: practice!.version, variant: variant.id, choices: [], cursor: 0, frozen: false };
    setMilestoneId(undefined);
    setChooseScene(false);
    setNewVariantId(onVerification && variant.id !== practice?.variants[0].id && !progress?.session.seen.includes(variant.id) ? draft.id : undefined);
    change(session => ({...session, seen: [...new Set([...session.seen, variant.id])], draft, resultId: undefined}));
  }

  function send(draft: Draft) {
    void act(async () => {
      let frozen: Draft;
      try {
        const latestProgress = draft.frozen ? await readProgress(transition)
          : (await editProgress(transition, progress!.session.revision, session => ({...session, draft: {...draft, frozen: true}}))).progress;
        setProgress(latestProgress);
        const current = latestProgress.session.draft;
        if (!current?.frozen || current.id !== draft.id) {
          setError('Outra aba atualizou a prática. Confira o registro mais recente.');
          return;
        }
        frozen = current;
      } catch {
        setError('Não foi possível salvar a tentativa. Nenhuma resposta foi enviada.');
        setRetrySubmission(true);
        return;
      }
      let result;
      try {
        result = await evaluateAttempt({id: frozen.id, variant: frozen.variant, version: frozen.version, choices: frozen.choices}, transition);
        const epoch = ++refreshEpoch.current;
        const latest = await loadPractice(undefined, transition);
        if (epoch === refreshEpoch.current) activePractice.current = latest;
        if (epoch !== refreshEpoch.current) {
          setError('O percurso foi atualizado. Tente conferir novamente.');
          return;
        }
        setPractice(latest);
        if (!latest.enabled || latest.version !== frozen.version
            || !latest.variants.some(variant => variant.id === frozen.variant)) return;
      } catch (failure) {
        if (failure instanceof PracticeChanged) {
          if (failure.status === 409) setObsoleteDraftId(frozen.id);
          await refresh();
          if (failure.status === 409) return;
        }
        setError('Não foi possível conferir. Suas escolhas foram preservadas.');
        return;
      }
      try {
        const saved = await confirmProgress(transition, result, () => activePractice.current?.enabled === true
          && activePractice.current.version === result.version);
        setProgress(saved.progress);
        setMilestoneId(saved.milestone ? result.id : undefined);
      } catch {
        setError('Não foi possível salvar o resultado. Suas escolhas foram preservadas. Tente conferir novamente.');
      }
    }, true);
  }

  const draft = progress?.session.draft;
  const variant = practice?.variants.find(item => item.id === draft?.variant);
  const incompatible = draft && (!variant || draft.id === obsoleteDraftId || draft.version !== practice?.version
    || !draft.choices.every(c => variant.questions.some(q => q.id === c.questionId && q.options.some(o => o.id === c.optionId))));
  const result = progress?.session.resultId === progress?.result?.id ? progress?.result : undefined;
  const milestone = Boolean(result && result.id === milestoneId);
  const available = practice && (practice.enabled || mayReadDisabled) && progress && !loadError;
  const unlocked = Boolean(available && progress.unlocked);
  const readingUnlocked = Boolean(available && mayVerify && contextProgress?.unlocked);
  const combineUnlocked = Boolean(available && combineProgress?.unlocked);
  const cannotVerify = onVerification && !mayVerify;
  const title = !available ? 'Percurso guiado' : onMap ? 'Mapa do percurso' : onInterpret ? 'Interpretar' : onReading ? 'Ler em contexto'
    : onCombine ? combineUnlocked ? 'Um teste na cozinha' : 'Combinar cartas'
    : cannotVerify ? `Verificação de ${prerequisite}` : milestone ? onCombineVerification ? 'Combinar cartas está disponível.' : onVerification ? 'Ler em contexto está disponível.' : 'Interpretar desbloqueada'
    : chooseScene ? 'Fazer nova tentativa' : draft && !incompatible ? draft.cursor === 'review' ? 'Revisar escolhas'
      : draft.id === newVariantId && draft.cursor === 0 ? onCombineVerification ? 'Nova tentativa: ensaio de canto.' : 'Nova tentativa: exposição de ilustrações.' : variant?.title
    : !draft && result ? result.total === count ? 'Prática confirmada' : 'Vamos comparar'
      : onCombineVerification ? 'Duas cartas, uma pergunta' : onVerification ? 'A pergunta muda, a carta fica' : 'Observar';
  const study = available && !onMap && !cannotVerify && (onInterpret ? unlocked : onReading ? readingUnlocked : onCombine ? combineUnlocked : Boolean(draft || result));
  const another = practice?.variants.find(v => v.id !== 'major-01-magician' && !progress?.session.seen.includes(v.id));
  const studyingDraft = available && !onMap && !onInterpret && !onReading && !onCombine && !cannotVerify && draft && variant && !incompatible;
  const currentQuestion = studyingDraft && typeof draft.cursor === 'number' ? variant.questions[draft.cursor] : undefined;
  const backToTarot = onMap || (practice?.enabled === false && !mayReadDisabled);
  const questionId = currentQuestion?.id;
  const editingQuestion = studyingDraft && draft.editingReview && Boolean(questionId);
  const draftId = studyingDraft ? draft.id : undefined;
  const canFocus = Boolean(available || loadError || practice?.enabled === false);

  useEffect(() => {
    if (canFocus) (editingQuestion ? questionHeading : heading).current?.focus();
  }, [canFocus, draftId, editingQuestion, path, questionId, title]);

  useEffect(() => {
    if (error) errorNotice.current?.focus();
  }, [error]);

  const feedback = result?.items.map((item, i) => <section className="guided-panel" key={item.questionId}>
    <h2>{i + 1}. {item.correct ? 'Reconhecida' : 'Vale rever'}</h2><p>{item.prompt}</p><p>Sua escolha: {item.selected}</p><p>{item.feedback}</p>
  </section>);

  const body = <div className="guided-body">
    <a className="guided-back" href={backToTarot ? tarot : guidedPath}>
      {backToTarot ? '‹ Voltar à trilha de Tarô' : '‹ Voltar ao mapa do percurso'}
    </a>
    <p className="guided-kicker">Percurso guiado de Tarô</p>
    <h1 ref={heading} tabIndex={-1}>{title}</h1>
    {loadError ? <><p role="alert">{loadError}</p><button onClick={() => void refresh()}>Tentar carregar novamente</button></>
       : practice && !practice.enabled && !mayReadDisabled ? <p>Percurso indisponível.</p>
      : !available ? <p role="status">Carregando o percurso…</p>
       : onMap ? <>
         {!practice.enabled && <p>Percurso indisponível.</p>}
        <section className="guided-panel guided-map-step"><h2>Observar</h2>
          <p>{unlocked ? 'Critério atingido · três acertos na mesma tentativa' : 'Disponível · localize pistas e reconheça sentidos possíveis.'}</p>
           {practice.enabled && <a className={`guided-action${unlocked ? '' : ' primary'}`} href={observe}>{draft ? 'Retomar prática' : result ? 'Rever devolutiva' : 'Abrir Observar'}</a>}
        </section>
        <section className="guided-panel guided-map-step" data-closed={!unlocked}><h2>Interpretar</h2>
          <p>{unlocked ? 'Disponível' : 'Fechada · a prévia está disponível.'}</p>
            {practice.enabled && <a className={`guided-action${unlocked && !readingUnlocked ? ' primary' : ''}`} href={interpret}>{unlocked ? 'Começar Interpretar' : 'Ver prévia de Interpretar'}</a>}
            {practice.enabled && unlocked && <a className="guided-action" href={verification}>{contextProgress?.session.draft ? 'Retomar verificação' : contextProgress?.result ? 'Rever devolutiva de Interpretar' : 'Fazer verificação de Interpretar'}</a>}
         </section>
         <section className="guided-panel guided-map-step" data-closed={!readingUnlocked}><h2>Ler em contexto</h2>
           <p>{readingUnlocked ? 'Disponível' : 'Fechada · a prévia está disponível.'}</p>
            <a className={`guided-action${readingUnlocked && !combineUnlocked ? ' primary' : ''}`} href={reading}>{readingUnlocked ? 'Começar Ler em contexto' : 'Ver prévia de Ler em contexto'}</a>
            {practice.enabled && readingUnlocked && <a className="guided-action" href={readingVerification}>{combineProgress?.session.draft ? 'Retomar verificação de Ler em contexto' : combineProgress?.result ? 'Rever devolutiva de Ler em contexto' : 'Fazer verificação de Ler em contexto'}</a>}
          </section>
          <section className="guided-panel guided-map-step" data-closed={!combineUnlocked}><h2>Combinar cartas</h2>
            <p>{combineUnlocked ? 'Disponível' : 'Fechada · a prévia está disponível.'}</p>
            <a className={`guided-action${combineUnlocked ? ' primary' : ''}`} href={combine}>{combineUnlocked ? 'Começar Combinar cartas' : 'Ver prévia de Combinar cartas'}</a>
          </section>
        <a className="guided-action" href={catalog}>Consultar cartas livremente</a>
        <p>Este é o mapa do percurso guiado. O mapa da aula de O Louco continua livre.</p>
       </> : onInterpret ? unlocked ? <>
         <a className="guided-action primary" href={verification}>Abrir verificação de Interpretar</a>
         <InterpretPractice />
       </> : <>
        <p className="guided-state"><strong>Fechada · Prévia</strong></p>
        <h2>O que você vai aprender</h2><p>Explorar sentidos possíveis para uma pista da carta e reconhecer o que sustenta cada associação.</p>
        <h2>Como liberar</h2><p>Acerte as três perguntas de Observar na mesma tentativa.</p>
        <a className="guided-action primary" href={observe}>Ir para Observar</a>
        <a className="guided-action" href={catalog}>Consultar cartas livremente</a>
       </> : onReading ? readingUnlocked ? <>
         {practice.enabled && <a className="guided-action primary" href={readingVerification}>Fazer verificação de Ler em contexto</a>}
         <ReadingPractice />
       </> : <>
         <p className="guided-state"><strong>Fechada · Prévia</strong></p>
         <h2>O que você vai aprender</h2><p>Faça uma leitura de uma carta: compare duas possibilidades e escolha a que conversa mais diretamente com sua pergunta.</p>
         <h2>Como liberar</h2><p>Acerte as duas perguntas da verificação de Interpretar na mesma tentativa.</p>
         {practice.enabled && <a className="guided-action primary" href={mayVerify ? verification : interpret}>{mayVerify ? 'Abrir verificação de Interpretar' : 'Ver prévia de Interpretar'}</a>}
         <a className="guided-action" href={catalog}>Consultar cartas livremente</a>
       </> : onCombine ? combineUnlocked ? <CombinePractice /> : <>
         <p className="guided-state"><strong>Fechada · Prévia</strong></p>
         <h2>O que você vai praticar</h2><p>Use duas cartas para responder à mesma pergunta. Veja como um detalhe da segunda carta pode mudar o que você faria a partir da primeira.</p>
         <h2>Como liberar</h2><p>Acerte os dois itens da verificação de Ler em contexto na mesma tentativa.</p>
         {practice.enabled && <a className="guided-action primary" href={readingUnlocked ? readingVerification : reading}>{readingUnlocked ? 'Fazer verificação de Ler em contexto' : 'Ver prévia de Ler em contexto'}</a>}
         <a className="guided-action" href={catalog}>Consultar cartas livremente</a>
       </> : cannotVerify ? <>
         <p>Libere {prerequisite} para iniciar a verificação.</p>
         <a className="guided-action primary" href={prerequisitePath}>Ver prévia de {prerequisite}</a>
         <a className="guided-action" href={catalog}>Consultar cartas livremente</a>
       </> : <>
        {(error || retrySave || submitting || (studyingDraft && draft.frozen)) &&
          <div className="guided-notice" data-error={Boolean(error)}>
            {error && <p ref={errorNotice} tabIndex={-1} role="alert">{error}</p>}
            {retrySave && <button className="primary" onClick={retrySave} disabled={busy}>Tentar salvar novamente</button>}
            {submitting ? <p role="status">Conferindo respostas…</p>
              : studyingDraft && (draft.frozen || retrySubmission) && <>
                {!error && <p role="status">Conferência não confirmada. Você pode reenviar as mesmas escolhas.</p>}
                <button className="primary" disabled={busy || !!retrySave} onClick={() => send(draft)}>Tentar conferir novamente</button>
              </>}
          </div>}
        {milestone && result ? <>
           <p className="guided-state guided-score"><strong>{count} de {count} na mesma tentativa</strong></p>
           <LumeGuide guide={{mood: 'welcoming', message: result.success!}} />
           {onVerification && <p>{onCombineVerification ? fullCombineMessage : fullReadingMessage}</p>}
           <a className="guided-action primary" href={nextPath}>{nextLabel}</a>
           <a className="guided-action" href={guidedPath}>Continuar depois</a>
           {onVerification && feedback}
        </> : studyingDraft ? <>
          {currentQuestion ? <>
              <p className="guided-kicker">{unit} {Number(draft.cursor) + 1} de {count}</p>
              {draft.id === newVariantId && draft.cursor === 0 && <p>Agora você vai usar {onCombineVerification ? 'outras cartas' : 'outra carta'} em outra situação. As respostas começam em branco.</p>}
              {variant.scene && <p>{variant.scene}</p>}
               {variant.contextQuestion && <p><strong>{variant.contextQuestion}</strong></p>}
             <div className="guided-question-meter" aria-hidden="true">
               {variant.questions.map((q, i) => <span key={q.id} data-current={i === draft.cursor} />)}
             </div>
            <AttemptCards variant={variant} />
            <fieldset className="guided-options" disabled={busy || !!retrySave}>
              <legend ref={questionHeading} tabIndex={-1}>{currentQuestion.prompt}</legend>
              {currentQuestion.options.map(option => <label key={option.id}>
                <input type="radio" name={currentQuestion.id} checked={unsavedChoice?.questionId === currentQuestion.id
                  ? unsavedChoice.optionId === option.id : draft.choices.some(c => c.questionId === currentQuestion.id && c.optionId === option.id)}
                  onChange={() => {
                    const choice = {questionId: currentQuestion.id, optionId: option.id};
                     change(session => ({...session, draft: {...draft, choices: [...draft.choices.filter(c => c.questionId !== currentQuestion.id), choice]}}), choice);
                  }} />
                 <span>{option.id}. {option.label}<small className="guided-selected" aria-hidden="true">Selecionada</small></span>
              </label>)}
            </fieldset>
            <button className="primary" disabled={busy || !!retrySave} onClick={() => {
               const cursor = draft.editingReview || draft.cursor === count - 1 ? 'review' : Number(draft.cursor) + 1;
               change(session => ({...session, draft: {...draft, cursor, editingReview: false}}));
             }}>{draft.editingReview || draft.cursor === count - 1 ? 'Revisar escolhas' : onCombineVerification ? 'Próximo item' : 'Próxima pergunta'}</button>
            {typeof draft.cursor === 'number' && draft.cursor > 0 && <button disabled={busy || !!retrySave}
               onClick={() => change(session => ({...session, draft: {...draft, cursor: Number(draft.cursor) - 1}}))}>{onCombineVerification ? 'Item anterior' : 'Pergunta anterior'}</button>}
          </> : <>
              <p className="guided-kicker">{variant.title} · {draft.choices.length} de {count} {onCombineVerification ? 'respondidos' : 'respondidas'}</p>
              {variant.scene && <p>{variant.scene}</p>}
               {variant.contextQuestion && <p><strong>{variant.contextQuestion}</strong></p>}
             {!draft.frozen && !submitting && !retrySubmission &&
                <p className="guided-state">{draft.choices.length < count ? onCombineVerification ? 'Responda aos itens pendentes para conferir.' : 'Responda às perguntas pendentes para conferir.' : 'Escolhas prontas para conferir.'}</p>}
             <AttemptCards variant={variant} />
            {variant.questions.map((q, i) => {
              const option = q.options.find(o => draft.choices.some(c => c.questionId === q.id && c.optionId === o.id));
                return <section className="guided-panel guided-review-item" data-pending={!option} key={q.id}><h2>{unit} {i + 1}</h2>{onVerification && <p>{q.prompt}</p>}<p>{option ? `${option.id}. ${option.label}` : 'Sem resposta'}</p>
                <button disabled={busy || !!retrySave || (onCombineVerification && draft.frozen)} onClick={() => {
                  change(session => ({...session, draft: {...draft, cursor: i, frozen: false, editingReview: true,
                     id: draft.frozen ? crypto.randomUUID() : draft.id}}));
                }}>{option ? 'Editar' : 'Responder'} {unit.toLowerCase()} {i + 1}</button></section>;
            })}
             {!draft.frozen && !submitting && !retrySubmission &&
                <button className="primary" disabled={busy || !!retrySave || draft.choices.length !== count} onClick={() => send(draft)}>Conferir respostas</button>}
          </>}
          <a className="guided-action" href={guidedPath}>{pause}</a>
         </> : onVerification && chooseScene ? <>
           <p>Qual cena você quer tentar de novo? As respostas começam em branco.</p>
           {practice.variants.map(v => <button key={v.id} disabled={busy || !!retrySave} onClick={() => start(v)}>{v.title}</button>)}
           <a className="guided-action" href={guidedPath}>Voltar ao mapa</a>
         </> : !draft && result && !progress.invalid ? onVerification ? <>
           <p className="guided-state"><strong>{result.total} de 2 nesta tentativa.</strong></p>
           <p>{onCombineVerification ? combineResultMessage(result) : result.success ?? readingFeedback[result.total]}</p>
            {onCombineVerification && unlocked && <p>Combinar cartas continua disponível.</p>}
           {feedback}
           {unlocked && <a className="guided-action primary" href={nextPath}>{nextLabel}</a>}
           {(result.total < count || !another) && <button className={unlocked ? undefined : 'primary'} disabled={busy || !!retrySave}
             onClick={() => another ? start(another) : setChooseScene(true)}>Fazer nova tentativa</button>}
           <a className="guided-action" href={guidedPath}>Continuar depois</a>
         </> : <>
           <p className="guided-state"><strong>{result.title} · {result.total} de 3 acertos · Interpretar {unlocked ? 'disponível' : 'fechada'}</strong></p>
          {result.total < 3 && <LumeGuide guide={{mood: 'welcoming', message: 'Vamos comparar suas escolhas com a cena. Veja as pistas marcadas na devolutiva. '
            + (another ? 'Você pode experimentar outra carta ou continuar daqui mais tarde.' : 'Você pode refazer uma das práticas ou continuar daqui mais tarde.')}} />}
           {feedback}
          {unlocked && <a className="guided-action primary" href={interpret}>Começar Interpretar</a>}
          {another ? <button className="primary" disabled={busy || !!retrySave} onClick={() => start(another)}>Tentar com outra carta</button>
            : <>
              {practice.variants.length > 1 && <p>Estas são as duas práticas do piloto. Escolha qual quer refazer; seu avanço fica guardado.</p>}
              {practice.variants.map(v => <button key={v.id} disabled={busy || !!retrySave} onClick={() => start(v)}>Refazer com {v.title}</button>)}
            </>}
          <a className="guided-action" href={guidedPath}>{pause}</a>
        </> : <>
          {(incompatible || progress.invalid) && <p role="alert">{incompatible ? 'A prática mudou. Abra a versão atual para começar com escolhas em branco.' : 'Não foi possível recuperar a prática anterior. Você pode reiniciá-la.'}</p>}
          <LumeGuide guide={{mood: 'welcoming', message: practice.instructions}} />
          <button className="primary" disabled={busy || !!retrySave} onClick={() => start(variant ?? practice.variants[0])}>
             {incompatible || progress.invalid ? 'Reiniciar prática' : onCombineVerification ? 'Começar ensaio de placas' : 'Começar prática com O Mago'}</button>
           {onVerification ? <p>Preparação opcional: <a href={prerequisitePath}>Abrir prática apoiada de {prerequisite}</a>.</p>
             : <p>Preparação opcional: reveja <a href="/lessons/fool-first-step">O Louco</a> ou <a href={`/lessons/${lessonId}`}>Da imagem à interpretação</a>.</p>}
        </>}
      </>}
    {!available && <a className="guided-action" href={catalog}>Consultar cartas livremente</a>}
  </div>;

  return study ? <main className="guided-study">{body}</main> : <ContentShell preview>{body}</ContentShell>;
}
