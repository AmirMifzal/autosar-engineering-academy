import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import "../style.css";
import { NetworkLab } from "./NetworkLab";

function Standalone() {
  const [light, setLight] = useState(
    () => new URLSearchParams(location.search).get("theme") !== "night",
  );
  return (
    <div className={"academy networkEmbed" + (light ? " light" : "")}>
      <div className="netStandaloneHeading">
        <h1>3D network lab</h1>
        <button
          aria-label={light ? "Switch to night mode" : "Switch to day mode"}
          onClick={() => setLight(!light)}
        >
          {light ? <Moon /> : <Sun />}
        </button>
      </div>
      <NetworkLab />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Standalone />);
