import { useState } from 'react';
import { soundEngine } from '../game/audio.ts';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className="mc-btn py-2 text-xs font-bold tracking-wide bg-[#0284c7] border-t-[#38bdf8] border-l-[#38bdf8] border-r-[#075985] border-b-[#0c4a6e] text-white"
      >
        {isInstallable ? 'Install App on Phone' : 'Mobile App Install'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="mc-panel w-full max-w-sm p-5 text-[#1f2937] flex flex-col gap-3">
            <h3 className="text-sm font-bold text-[#111827]">Install on Mobile Phone</h3>
            {isIOS ? (
              <p className="text-xs leading-relaxed text-[#374151]">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Tap <strong>Add to Home Screen</strong> to install fullscreen.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#374151]">
                1. Open this game link in <strong>Android Chrome</strong>.<br />
                2. Tap the <strong>⋮ Menu</strong> and select <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to launch fullscreen like a native game.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowGuide(false);
              }}
              className="mc-btn mc-btn-green py-2 text-xs font-bold"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 bg-[#b45309] border-2 border-[#fde047] px-3 py-1.5 text-xs font-bold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      Offline Mode — Singleplayer Ready
    </div>
  );
}
