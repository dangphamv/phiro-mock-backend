import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { buttonClass } from '@/shared/ui/button'

/** Route-level error boundary: a render crash or a failed lazy chunk shows this instead of a blank page. */
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  if (!notFound) console.error(error)
  return <ErrorPage notFound={notFound} />
}

export const NotFound = () => <ErrorPage notFound />

function ErrorPage({ notFound }: { notFound: boolean }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="font-display text-3xl">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="text-muted">
        {notFound ? 'The page you are looking for does not exist.' : 'The page failed to load. Reloading usually fixes it.'}
      </p>
      <div className="flex gap-3">
        {!notFound && (
          <button type="button" onClick={() => window.location.reload()} className={buttonClass('dark')}>
            Reload
          </button>
        )}
        <Link to="/" className={buttonClass('outline')}>
          Back to catalog
        </Link>
      </div>
    </div>
  )
}
