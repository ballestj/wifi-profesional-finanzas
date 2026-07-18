export type Client = {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  email: string | null;
  status: "active" | "inactive";
  created_at: string;
};

export type Equipment = {
  id: string;
  client_id: string;
  type: string;
  model: string;
  version: string | null;
  ip_address: string | null;
  install_date: string;
  status: "active" | "removed";
  notes: string | null;
  updated_at: string;
};

export type Visit = {
  id: string;
  client_id: string;
  date: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
};

export type VisitItem = {
  id: string;
  visit_id: string;
  equipment_id: string | null;
  action_type: "install" | "update" | "maintenance" | "removal";
  old_value: string | null;
  new_value: string | null;
  notes: string | null;
  created_at: string;
};

export type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  date: string;
  client_id: string | null;
  visit_id: string | null;
  category: string | null;
  description: string | null;
  invoiced: boolean;
  invoice_amount: number | null;
  payment_method: string | null;
  card_fee: number | null;
  renta_withheld: number | null;
  iva_withheld: number | null;
  net_received: number | null;
  created_at: string;
};
