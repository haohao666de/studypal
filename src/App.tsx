import AboutSection from './components/AboutSection'
import HeroSection from './components/HeroSection'
import NavBar from './components/NavBar'
import ProjectsSection from './components/ProjectsSection'

function App() {
  return (
    <>
      <NavBar />
      <main>
        <HeroSection />
        <AboutSection />
        <ProjectsSection />
      </main>
    </>
  )
}

export default App
