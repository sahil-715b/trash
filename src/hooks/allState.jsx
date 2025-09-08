import { createContext, useReducer } from "react";


export const AllStates = createContext();


const reducer = (state, action) => {
    switch (action.type){
        case "add":
            return {...state, ...action.payload};
           
        case "remove":
            let temp = {};
            Object.keys(state).forEach((s)=>{
                if(s != action.payload){
                    temp[s] = state[s]
                }
            });

            return temp;
        default :
            return state;
    }
}

export const AllStateProviders = ({children}) => {
    const [allState, setAllState] = useReducer(reducer, {});

    return (
        <AllStates.Provider value={{allState, setAllState}}>
            {children}
        </AllStates.Provider>
    )
}