import { PageHeader } from "@/components/ui";
import { PairingCode } from "@/components/security-panels";

export const metadata = { title: "Browser extension" };

export default function Page() {
  const steps = [
    "Build the extension: in the project's extension folder run npm install, then npm run build.",
    "In Chrome, open chrome://extensions and turn on Developer mode.",
    "Choose Load unpacked and select the extension/dist folder.",
    "Generate a connect code here and type it into the extension.",
    "Right-click an image on any page and choose Check with VERITAS AI.",
  ];
  return (<>
    <PageHeader eyebrow="Extension" title="Add the browser extension" subtitle="It is not on the Chrome Web Store yet, so it is loaded from the project folder." />
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card"><h2 className="eyebrow mb-3">Install</h2><ol className="list-decimal space-y-3 pl-5 text-sm">{steps.map((s) => <li key={s}>{s}</li>)}</ol></section>
      <section className="card"><h2 className="eyebrow mb-3">Connect</h2><PairingCode /></section>
    </div>
  </>);
}
