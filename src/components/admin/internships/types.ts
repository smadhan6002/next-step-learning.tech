export interface InternshipPlan {
  id: number;
  internship_id: number;
  plan_order: number;
  duration_name: string;
  team_size: string;
  individual_price: number;
  team_price: number | null;
  features: string;
}

export interface Internship {
  id: number;
  internship_type: string;
  title: string;
  subtitle: string;
  description: string;
  status: string;
  image: string;
  created_at: string;
  domains?: string;
  internship_plans?: InternshipPlan[];
}

export interface PlanData {
  id?: number;
  duration_name: string;
  team_size: string;
  individual_price: number | '';
  team_price: number | '';
  features: string;
}

export interface InternshipFormData {
  internship_type: string;
  title: string;
  subtitle: string;
  description: string;
  status: string;
  image: string;
  domains?: string;
  plans: PlanData[];
}
