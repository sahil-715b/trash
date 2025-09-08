import { HashRouter } from "react-router"
import RouterProvide from "./routes/RouteProvide"

function App() {

  return (
    <>
      <HashRouter>
        <RouterProvide />
      </HashRouter>
    </>
  )
}

export default App
