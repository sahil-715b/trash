import { useRoutes } from "react-router"

import { routeConfig } from "./routeConfig"

export default function RouterProvide(){
    return useRoutes(routeConfig)
}