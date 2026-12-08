// The consent step of MCP sign-in. An AI app (Claude, ChatGPT, Cursor...)
// sends the person here from api/mcp/oauth/authorize with a signed request.
// They pick a project and an access level; allowing creates an API client
// ("MCP: <app>") whose token goes back to the app. Deleting that client on the
// Clients page revokes it.

import { useMutation, useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircleIcon, CheckCircle2Icon, PlugIcon } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { z } from 'zod';
import { AuthHeading } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { handleError, useTRPC } from '@/integrations/trpc/react';
import { rememberReturnPath } from '@/utils/resume-after-sign-in';
import { createTitle } from '@/utils/title';

export const Route = createFileRoute('/_public/oauth/consent')({
  head: () => ({
    meta: [
      { title: createTitle('Connect an AI app') },
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  }),
  validateSearch: z.object({ request: z.string().catch('') }),
  component: ConsentPage,
});

function ConsentPage() {
  const { request } = Route.useSearch();
  const trpc = useTRPC();
  const session = useQuery(trpc.auth.session.queryOptions());

  if (!request) {
    return (
      <Problem
        description="Start the connection again from the AI app."
        title="This link is incomplete"
      />
    );
  }
  if (session.isPending) {
    return <Loading />;
  }
  if (!session.data?.session) {
    return <SignInFirst />;
  }
  return <Consent request={request} />;
}

function SignInFirst() {
  const goTo = (path: string) => {
    rememberReturnPath(window.location.pathname + window.location.search);
    window.location.assign(path);
  };
  return (
    <div className="col w-full gap-8">
      <AuthHeading
        description="An AI app wants to read your FlarePanel analytics. Sign in to choose what it can see."
        title="Connect an AI app"
      />
      <div className="col gap-3">
        <Button className="w-full" onClick={() => goTo('/login')} size="xl">
          Sign in to continue
        </Button>
        <Button
          className="w-full"
          onClick={() => goTo('/onboarding')}
          size="xl"
          variant="outline"
        >
          Create an account
        </Button>
      </div>
    </div>
  );
}

function Consent({ request }: { request: string }) {
  const trpc = useTRPC();
  const orgFieldId = useId();
  const projectFieldId = useId();
  const readId = useId();
  const rootId = useId();

  const pending = useQuery({
    ...trpc.mcpOauth.describe.queryOptions({ request }),
    retry: false,
  });
  const organizations = useQuery(trpc.organization.list.queryOptions());
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [access, setAccess] = useState<'read' | 'root'>('read');
  const [leaving, setLeaving] = useState<'allow' | 'deny' | null>(null);

  useEffect(() => {
    const first = organizations.data?.[0];
    if (!organizationId && first) {
      setOrganizationId(first.id);
    }
  }, [organizations.data, organizationId]);

  const projects = useQuery({
    ...trpc.project.list.queryOptions({ organizationId }),
    enabled: Boolean(organizationId),
  });

  useEffect(() => {
    const list = projects.data ?? [];
    if (!list.some((project) => project.id === projectId)) {
      setProjectId(list[0]?.id ?? null);
    }
  }, [projects.data, projectId]);

  const decide = useMutation(
    trpc.mcpOauth.decide.mutationOptions({
      onSuccess({ redirectTo }, variables) {
        setLeaving(variables.decision);
        window.location.assign(redirectTo);
      },
      onError: handleError,
    })
  );

  if (pending.isError) {
    return (
      <Problem
        description={pending.error.message}
        title="This sign-in request can't be used"
      />
    );
  }
  if (!(pending.data && organizations.data)) {
    return <Loading />;
  }

  const app = pending.data.clientName;

  if (leaving) {
    return (
      <div className="col w-full gap-6">
        <div className="row items-center gap-3">
          <CheckCircle2Icon className="shrink-0 text-emerald-500" size={22} />
          <h1 className="font-semibold text-2xl tracking-tight">
            {leaving === 'allow' ? `${app} is connected` : 'Request declined'}
          </h1>
        </div>
        <p className="text-base text-muted-foreground">
          Returning you to {app}. If nothing happens, switch back to the app;
          you can close this tab.
        </p>
      </div>
    );
  }

  if (organizations.data.length === 0) {
    return (
      <Problem
        description="Create a project first, then start the connection again from the app."
        title="You have no projects yet"
      />
    );
  }

  const canAllow = Boolean(projectId) && !decide.isPending;

  return (
    <div className="col w-full gap-8">
      <div className="col gap-4">
        <div className="grid size-11 place-items-center rounded-xl border bg-def-100">
          <PlugIcon className="text-muted-foreground" size={20} />
        </div>
        <AuthHeading
          description={
            <>
              <strong className="font-medium text-foreground">{app}</strong>{' '}
              wants to read your analytics through FlarePanel's MCP server.
            </>
          }
          title={`Connect ${app}`}
        />
      </div>

      <div className="col gap-5">
        {organizations.data.length > 1 && (
          <div className="col gap-2">
            <Label htmlFor={orgFieldId}>Workspace</Label>
            <Select
              onValueChange={(value) => {
                setOrganizationId(value);
                setProjectId(null);
              }}
              value={organizationId ?? ''}
            >
              <SelectTrigger className="w-full" id={orgFieldId}>
                <SelectValue placeholder="Choose a workspace" />
              </SelectTrigger>
              <SelectContent>
                {organizations.data.map((org) => (
                  <SelectItem key={org.id} value={org.id}>
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="col gap-2">
          <Label htmlFor={projectFieldId}>Project</Label>
          <Select
            disabled={!projects.data?.length}
            onValueChange={setProjectId}
            value={projectId ?? ''}
          >
            <SelectTrigger className="w-full" id={projectFieldId}>
              <SelectValue
                placeholder={
                  projects.isPending ? 'Loading projects' : 'No projects'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {projects.data?.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="col gap-2">
          <Label>Access</Label>
          <RadioGroup
            className="col gap-2"
            onValueChange={(value) => setAccess(value as 'read' | 'root')}
            value={access}
          >
            <AccessOption
              description="Reads this project's analytics. Nothing else."
              id={readId}
              title="This project, read only"
              value="read"
            />
            <AccessOption
              description="Reads every project in the workspace, and can create dashboards and reports."
              id={rootId}
              title="Whole workspace"
              value="root"
            />
          </RadioGroup>
        </div>

        <p className="text-muted-foreground text-sm">
          {app} goes back to{' '}
          <span className="font-medium text-foreground">
            {pending.data.returnTo}
          </span>
          . Only allow this if you started it from {app}. To revoke access,
          delete the key named “MCP: {app}” in the project's settings under
          Clients.
        </p>
      </div>

      <div className="col gap-3">
        <Button
          className="w-full"
          disabled={!canAllow}
          loading={decide.isPending && decide.variables?.decision === 'allow'}
          onClick={() =>
            projectId &&
            decide.mutate({ decision: 'allow', request, projectId, access })
          }
          size="xl"
        >
          Allow
        </Button>
        <Button
          className="w-full"
          disabled={decide.isPending}
          loading={decide.isPending && decide.variables?.decision === 'deny'}
          onClick={() => decide.mutate({ decision: 'deny', request })}
          size="xl"
          variant="outline"
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

function AccessOption({
  id,
  value,
  title,
  description,
}: {
  id: string;
  value: string;
  title: string;
  description: string;
}) {
  return (
    <label
      className="row cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-[[data-state=checked]]:border-foreground/40 has-[[data-state=checked]]:bg-def-100"
      htmlFor={id}
    >
      <RadioGroupItem className="mt-0.5" id={id} value={value} />
      <span className="col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-sm">{description}</span>
      </span>
    </label>
  );
}

function Loading() {
  return (
    <div className="row justify-center py-12">
      <Spinner />
    </div>
  );
}

function Problem({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="row items-start gap-3 rounded-xl bg-destructive/10 p-4">
      <AlertCircleIcon className="mt-0.5 shrink-0 text-destructive" size={18} />
      <div className="col gap-0.5">
        <div className="font-medium">{title}</div>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
    </div>
  );
}
