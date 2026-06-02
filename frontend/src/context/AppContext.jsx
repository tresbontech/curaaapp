import { createContext, useReducer, useCallback } from 'react'

export const AppContext = createContext(null)

const initialState = {
  toasts: [],
  modalOpen: false,
  modalContent: null,
  searchFilters: {
    city: '',
    minRent: '',
    maxRent: '',
    bedrooms: '',
  },
}

let toastId = 0

function appReducer(state, action) {
  switch (action.type) {
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, { id: ++toastId, ...action.toast }] }
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.id) }
    case 'OPEN_MODAL':
      return { ...state, modalOpen: true, modalContent: action.content }
    case 'CLOSE_MODAL':
      return { ...state, modalOpen: false, modalContent: null }
    case 'SET_SEARCH_FILTERS':
      return { ...state, searchFilters: { ...state.searchFilters, ...action.filters } }
    case 'RESET_SEARCH_FILTERS':
      return { ...state, searchFilters: initialState.searchFilters }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  const addToast = useCallback(({ message, type = 'info', duration = 4000 }) => {
    const id = ++toastId
    dispatch({ type: 'ADD_TOAST', toast: { id, message, type } })
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', id }), duration)
  }, [])

  const removeToast = useCallback((id) => {
    dispatch({ type: 'REMOVE_TOAST', id })
  }, [])

  const openModal = useCallback((content) => {
    dispatch({ type: 'OPEN_MODAL', content })
  }, [])

  const closeModal = useCallback(() => {
    dispatch({ type: 'CLOSE_MODAL' })
  }, [])

  const setSearchFilters = useCallback((filters) => {
    dispatch({ type: 'SET_SEARCH_FILTERS', filters })
  }, [])

  const resetSearchFilters = useCallback(() => {
    dispatch({ type: 'RESET_SEARCH_FILTERS' })
  }, [])

  return (
    <AppContext.Provider value={{
      ...state,
      addToast,
      removeToast,
      openModal,
      closeModal,
      setSearchFilters,
      resetSearchFilters,
    }}>
      {children}
    </AppContext.Provider>
  )
}
