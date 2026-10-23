import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

function App() {



// the dynamic states that constantly update which affect the presentation layer
  const [response, setResponse] = useState("")
  const [loading, setLoading] = useState(false)
  

// This is a simple async function to fetch from the FastAPI endpoint and handle error
  async function pingBackend(){
    setLoading(true)

    try {
      const res = await fetch('http://localhost:8000')
      const data = await res.json()
      setResponse(JSON.stringify(data))
    } catch {
      setResponse("Failed to connect to ur backend")
    } finally {
      setLoading(false)
    }


  }

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        
        {/* this is the button and simple boolean logic to display results */}  
        <button
          type="button"
          className="counter"
          onClick={pingBackend}
          disabled={loading}
        >
          {loading ? 'Pinging...' : 'Ping Backend'}
          
        </button>
        {response && <p>Response: {response} </p>}
      </section>

    </>
  )
}

export default App
