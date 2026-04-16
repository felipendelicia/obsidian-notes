import { createContext, useContext, useRef } from 'react'

const SearchContext = createContext(null)

export function SearchProvider({ children }) {
  const inputRef = useRef(null)

  const focusSearch = () => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }

  return (
    <SearchContext.Provider value={{ inputRef, focusSearch }}>
      {children}
    </SearchContext.Provider>
  )
}

export function useSearch() {
  return useContext(SearchContext)
}
