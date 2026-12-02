import { useEffect, useState } from 'react'

function App () {
  const [apiStatus, setApiStatus] = useState('Connexion au backend en cours...')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    let active = true

    fetch('/api')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Erreur HTTP ${res.status}`)
        }
        return res.json()
      })
      .then((data) => {
        if (!active) return
        setApiStatus(data.message || 'API connectee')
        setIsError(false)
      })
      .catch((err) => {
        if (!active) return
        setApiStatus(`Backend indisponible (${err.message})`)
        setIsError(true)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <main style={{ maxWidth: '960px', margin: '48px auto', padding: '0 24px' }}>
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #d1d5db',
          borderRadius: '4px',
          padding: '24px'
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 600 }}>
          StudyRoom
        </h1>
        <p
          data-testid="api-status"
          style={{
            margin: 0,
            fontSize: '14px',
            color: isError ? '#b91c1c' : '#5b4b9a',
            fontWeight: 500
          }}
        >
          Statut API : {apiStatus}
        </p>
      </section>
    </main>
  )
}

export default App
