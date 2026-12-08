import { useAppContext } from '@/hooks/use-app-context';
import { isDemoShare } from '@/utils/demo-share';

/** Above a public share listed in DEMO_SHARE_IDS: the data is made up. */
export function DemoShareBanner({ shareId }: { shareId: string }) {
  const { demoShareIds } = useAppContext();
  if (!isDemoShare(shareId, demoShareIds)) {
    return null;
  }
  return (
    <div className="border-b bg-muted/50">
      <div className="row mx-auto max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-sm">
        <span className="text-muted-foreground">
          Demo with sample data from a made-up company
        </span>
        <span aria-hidden className="text-muted-foreground">
          ·
        </span>
        <a
          className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          href="/onboarding"
        >
          Start free
        </a>
      </div>
    </div>
  );
}
