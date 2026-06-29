import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAppBootstrap } from "./useAppBootstrap";

// Stage 4 will replace these with full screens. For Stage 1 they're
// minimal real components (not stubs/TODOs) so the routing shell is
// genuinely functional end to end.
function BootSplash() {
  return (
    <div className="dot-grid flex h-screen w-full flex-col items-center justify-center gap-6 bg-background">
      <div className="glyph-glow flex h-24 w-24 items-center justify-center rounded-3xl border border-border">
        <span className="font-display text-3xl">K</span>
      </div>
      <p className="text-xs uppercase tracking-widest text-muted-foreground">
        Krish FlashCards
      </p>
    </div>
  );
}

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-2 bg-background px-6 text-center">
      <h1 className="font-display text-xl">{title}</h1>
      <p className="text-sm text-muted-foreground">
        Built in a later stage of this build.
      </p>
    </div>
  );
}

export default function App() {
  const { isBooting } = useAppBootstrap();

  if (isBooting) return <BootSplash />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<PlaceholderScreen title="Home" />} />
        <Route path="/chat" element={<PlaceholderScreen title="Chat" />} />
        <Route path="/chat/:chatId" element={<PlaceholderScreen title="Chat" />} />
        <Route path="/library" element={<PlaceholderScreen title="Library" />} />
        <Route path="/collections" element={<PlaceholderScreen title="Collections" />} />
        <Route path="/collections/:collectionId" element={<PlaceholderScreen title="Collection" />} />
        <Route path="/document/:documentId" element={<PlaceholderScreen title="Document" />} />
        <Route path="/flashcards/:setId" element={<PlaceholderScreen title="Flashcards" />} />
        <Route path="/quiz/:quizId" element={<PlaceholderScreen title="Quiz" />} />
        <Route path="/settings" element={<PlaceholderScreen title="Settings" />} />
        <Route path="/profile" element={<PlaceholderScreen title="Profile" />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
