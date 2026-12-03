import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@/app/store';

export interface ICartPanelState {
  open: boolean;
}

const initialState: ICartPanelState = { open: false };

/** Whether the header's cart is open; kept out of the cart itself, which is stored. */
const cartPanelSlice = createSlice({
  name: 'cartPanel',
  initialState,
  reducers: {
    setCartOpen: (state, action: PayloadAction<boolean>) => {
      state.open = action.payload;
    },
  },
});

export const { setCartOpen } = cartPanelSlice.actions;
export const cartPanelReducer = cartPanelSlice.reducer;

export const selectCartOpen = (state: RootState): boolean => state.cartPanel.open;
