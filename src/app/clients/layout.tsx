import ClientListPane from "@/components/ClientListPane";

export default function ClientsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="split-pane">
      <ClientListPane />
      <div className="split-pane-detail">{children}</div>
    </div>
  );
}
