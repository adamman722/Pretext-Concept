import { useState } from "react";
import { BackgroundFlow } from "./components/BackgroundFlow";
import { InteractiveDemo } from "./components/InteractiveDemo";

export default function App() {
  const [showDemo, setShowDemo] = useState(true);

  return (
    <div className="app">
      <BackgroundFlow />
      <main className="main">
        {showDemo ? (
          <InteractiveDemo onClose={() => setShowDemo(false)} />
        ) : (
          <button
            className="restore-btn"
            onClick={() => setShowDemo(true)}
            aria-label="Show demo panel"
          >
            pretext
          </button>
        )}
      </main>
    </div>
  );
}
