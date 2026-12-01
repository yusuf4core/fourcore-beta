import { createFileRoute } from "@tanstack/react-router";
import { ExerciseBrowser } from "@/components/fc/ExerciseLibrarySheet";
import { PageHeader, body } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/_authenticated/_app/library")({
  head: pageHead("Library", "Browse 150+ exercises by muscle, equipment and type with form cues and muscle maps."),
  component: LibraryScreen,
});

function LibraryScreen() {
  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Library" backTo="/train" backLabel="Training" />
      <div style={body}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <ExerciseBrowser />
        </div>
      </div>
    </div>
  );
}