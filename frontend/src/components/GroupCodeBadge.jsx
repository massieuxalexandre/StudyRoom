import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'

function GroupCodeBadge ({ groupCode, showCopy = true }) {
  const [copyState, setCopyState] = useState({ status: 'idle', tick: false })
  const timeoutRef = useRef(null)

  useEffect(() => () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
  }, [])

  async function handleCopy () {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(groupCode)
      setCopyState((prev) => ({ status: 'copied', tick: !prev.tick }))
    } catch {
      setCopyState((prev) => ({ status: 'failed', tick: !prev.tick }))
    }

    timeoutRef.current = setTimeout(() => {
      setCopyState((prev) => ({ status: 'idle', tick: prev.tick }))
    }, 2000)
  }

  const isCopied = copyState.status === 'copied'
  const isFailed = copyState.status === 'failed'
  const suffix = copyState.tick ? '\u00A0' : ''
  const statusText = isCopied
    ? `Code ${groupCode} copié${suffix}`
    : isFailed
      ? `Impossible de copier le code${suffix}`
      : ''

  return (
    <span className="group-code-badge-wrap">
      <span className="badge badge--group">
        Groupe · Code : <code className="group-code-value">{groupCode}</code>
      </span>
      {showCopy ? (
        <>
          <button
            type="button"
            className={
              isCopied
                ? 'btn btn-secondary btn-xs copy-code-btn copy-code-btn--copied'
                : 'btn btn-secondary btn-xs copy-code-btn'
            }
            onClick={handleCopy}
          >
            {isCopied ? 'Copié !' : isFailed ? 'Échec' : 'Copier'}
          </button>
          <span className="visually-hidden" role="status">
            {statusText}
          </span>
        </>
      ) : null}
    </span>
  )
}

GroupCodeBadge.propTypes = {
  groupCode: PropTypes.string.isRequired,
  showCopy: PropTypes.bool
}

export default GroupCodeBadge
