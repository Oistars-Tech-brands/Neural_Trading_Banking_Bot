import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  tier: 'standard' | 'premium' | 'private';
  status: 'active' | 'suspended' | 'dormant';
  risk_score: number;
  payout_destination: string | null;
  created_at: string;
}

export interface Account {
  id: string;
  customer_id: string;
  currency: string;
  balance: number;
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  asset_class: 'stock' | 'crypto' | 'forex' | 'commodity' | 'index';
  base_price: number;
}

export interface Trade {
  id: string;
  customer_id: string;
  asset_id: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  status: 'pending' | 'executed' | 'cancelled';
  created_at: string;
}

export interface Transaction {
  id: string;
  customer_id: string;
  kind: 'deposit' | 'withdrawal' | 'fee' | 'settlement';
  amount: number;
  currency: string;
  description: string | null;
  created_at: string;
}

export interface LiveQuote extends Asset {
  price: number;
  open: number;
  changePct: number;
  sparkline: number[];
}
