// The dashboard half of MCP sign-in (src/oauth.ts): the consent page reads the
// pending request, then the person allows or declines it. Allowing creates an
// API client for the chosen project and access, whose token goes back to the
// app inside a single-use code. Revoking is deleting that client.

import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../../rpc/base';
import { TRPCBadRequestError, TRPCNotFoundError } from '../../rpc/errors';
import {
  deniedRedirect,
  issueCode,
  OAuthError,
  readAuthorizationRequest,
} from './src/oauth';

const MAX_CLIENT_NAME = 120;

function requireSecret(secret: string | undefined): string {
  if (!secret) {
    throw new TRPCNotFoundError('Sign-in for AI apps is not set up here');
  }
  return secret;
}

async function readRequest(secret: string, value: string) {
  try {
    return await readAuthorizationRequest(secret, value);
  } catch (err) {
    if (err instanceof OAuthError) {
      throw new TRPCBadRequestError(err.message);
    }
    throw err;
  }
}

/** Where the app gets sent back to, shown so the person can recognise it. */
function returnHost(uri: string): string {
  const url = new URL(uri);
  return url.protocol === 'https:' || url.protocol === 'http:'
    ? url.host
    : `${url.protocol}//${url.host}`;
}

export const mcpOauthRouter = createTRPCRouter({
  describe: protectedProcedure
    .input(z.object({ request: z.string().max(40_000) }))
    .query(async ({ input, ctx }) => {
      const secret = requireSecret(ctx.config.auth.secret);
      const request = await readRequest(secret, input.request);
      return {
        clientName: request.n,
        returnTo: returnHost(request.r),
        expiresAt: request.exp,
      };
    }),

  decide: protectedProcedure
    .input(
      z.discriminatedUnion('decision', [
        z.object({
          decision: z.literal('allow'),
          request: z.string().max(40_000),
          projectId: z.string(),
          access: z.enum(['read', 'root']),
        }),
        z.object({
          decision: z.literal('deny'),
          request: z.string().max(40_000),
        }),
      ])
    )
    .mutation(async ({ input, ctx }) => {
      const secret = requireSecret(ctx.config.auth.secret);
      const request = await readRequest(secret, input.request);
      if (input.decision === 'deny') {
        return { redirectTo: deniedRedirect(request) };
      }

      const project = await ctx.db.project.findFirst({
        where: { id: input.projectId },
        select: { id: true, organizationId: true },
      });
      if (!project?.organizationId) {
        throw new TRPCNotFoundError('Project not found');
      }
      // The same rule as creating an API client by hand.
      await ctx.services.auth.requireOrganizationAdmin({
        userId: ctx.session.userId,
        organizationId: project.organizationId,
        message: 'Only workspace admins can connect AI apps',
      });

      const created = await ctx.services.client.createClientForOrganization(
        project.organizationId,
        {
          name: `MCP: ${request.n}`.slice(0, MAX_CLIENT_NAME),
          projectId: project.id,
          type: input.access,
        }
      );
      if (!created) {
        throw new TRPCNotFoundError('Project not found');
      }
      ctx.logger.info(
        {
          clientId: created.client.id,
          projectId: project.id,
          access: input.access,
        },
        'MCP OAuth: client created on consent'
      );

      const accessToken = Buffer.from(
        `${created.client.id}:${created.secret}`
      ).toString('base64');
      return {
        redirectTo: await issueCode(secret, { request, accessToken }),
      };
    }),
});
