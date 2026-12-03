import { configureStore } from '@reduxjs/toolkit';
import { api } from '@/api/api';
import { apiStatusReducer } from '@/features/apiStatus/apiStatusSlice';
import { cartPanelReducer } from '@/features/cartPanel/cartPanelSlice';
import { cartReducer, persistCart } from '@/features/cart/cartSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    cart: cartReducer,
    cartPanel: cartPanelReducer,
    apiStatus: apiStatusReducer,
  },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});

store.subscribe(() => persistCart(store.getState().cart));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
