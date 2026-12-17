import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isSoundOn, setSoundOn, subscribeSound } from "../../utils/sounds";

export default function SoundToggle({ className = "" }) {
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true);
  return (
    <button
      type="button"
      onClick={() => setSoundOn(!on)}
      aria-pressed={on}
      aria-label={on ? "Mute sound effects" : "Turn on sound effects"}
      title={on ? "Sound on" : "Sound off"}
      className={`rounded-full p-2 text-charcoal/60 transition hover:bg-sand-light hover:text-charcoal ${className}`}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}