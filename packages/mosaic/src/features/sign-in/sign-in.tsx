'use client';

import type { ReactElement, ReactNode } from 'react';

import { MosaicRoutingScope } from '../../routing/routing-scope';
import { mountPath } from '../../routing/slot';
import type { RoutingMode } from '../../routing/use-mosaic-location';
import type { RouterScope } from '../../routing/use-router';
import { useRouterScope } from '../../routing/use-router';
import { useSignInController } from './sign-in.controller';
import type { SignInReadyModel } from './sign-in.model';
import { useSignInModel } from './sign-in.model';
import type { SignInRedirectProps } from './sign-in.redirects';
import { signInRoutes } from './sign-in.routes';
import { SignInView } from './sign-in.view';
import { SignInFactorOne } from './sign-in-factor-one/sign-in-factor-one';
import { SignInStart } from './sign-in-start/sign-in-start';

type SignInRouting = Extract<RoutingMode, 'virtual' | 'path'>;

export interface SignInProps extends SignInRedirectProps {
  /**
   * Where the sign-in keeps its open step: `virtual` in memory, `path` in the pathname under `path`. Hash and query
   * routing aren't supported yet.
   *
   * @default 'virtual'
   */
  routing?: SignInRouting;
  /**
   * The pathname the sign-in is mounted at in path routing. Its steps go under it, as in
   * `/sign-in/factor-one`. Virtual routing doesn't use it.
   *
   * @default '/sign-in'
   */
  path?: string;
  /**
   * Keeps the sign-in's step under its own name, for a page with another routed component on it.
   * Only one routed component on a page can do without one. Virtual routing needs it too: the URL
   * doesn't change between steps, but a return from OAuth or an email uses the key to open the right
   * component. A step in a link Clerk builds opens the component without one. Path routing doesn't use
   * it.
   */
  routingKey?: string;
  fallback?: ReactNode;
}

type SignInRouter = RouterScope<typeof signInRoutes>;

export function SignIn({ routing = 'virtual', ...props }: SignInProps): ReactElement {
  return (
    <RoutedSignIn
      key={routing}
      {...props}
      routing={routing}
    />
  );
}

function RoutedSignIn({
  routing,
  path: mountedAt,
  routingKey,
  fallback = null,
  ...redirects
}: SignInProps & { routing: SignInRouting }): ReactElement {
  const path = mountPath(routing, mountedAt, '/sign-in', 'SignIn');
  const router = useRouterScope(signInRoutes, { routing, path, routingKey, name: 'SignIn', root: 'start' });

  if (router.route === undefined) {
    return <>{fallback}</>;
  }

  return (
    <MosaicRoutingScope scope={router.scope}>
      <SignInContent
        router={router}
        fallback={fallback}
        redirects={redirects}
        routing={{ routing, path }}
      />
    </MosaicRoutingScope>
  );
}

function SignInContent({
  router,
  fallback,
  redirects,
  routing,
}: {
  router: SignInRouter;
  fallback: ReactNode;
  redirects: SignInRedirectProps;
  routing: { routing: SignInRouting; path?: string };
}): ReactElement {
  const model = useSignInModel({ redirects, routing });

  if (model.status === 'loading') {
    return <>{fallback}</>;
  }

  return (
    <SignInFlow
      model={model}
      router={router}
    />
  );
}

function SignInFlow({ model, router }: { model: SignInReadyModel; router: SignInRouter }): ReactElement | null {
  const controller = useSignInController(model, { router });

  if (controller.status === 'hidden') {
    return null;
  }

  const { app, start, factorOne } = controller.model;

  return (
    <SignInView
      screen={controller.screen}
      start={
        <SignInStart
          {...controller.start}
          start={start}
          applicationName={app.applicationName}
        />
      }
      factorOne={
        <SignInFactorOne
          key={factorOne.signInId}
          {...controller.factorOne}
          factorOne={factorOne}
          applicationName={app.applicationName}
        />
      }
      applicationLogo={app.applicationLogo}
      renderBranding={app.renderBranding}
    />
  );
}
