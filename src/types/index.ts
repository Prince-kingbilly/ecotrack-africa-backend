import type { FieldPacket, ResultSetHeader } from 'mysql2/promise';

export interface User {
  id: number;
  email: string;
  display_name: string;
  role?: 'user' | 'admin' | 'authority';
  status?: 'active' | 'suspended' | 'banned';
  organization_id?: number;
  country?: string;
  created_at: string;
  updated_at?: string;
  password_hash?: string; // Optional for login queries
}

export interface Organization {
  id: number;
  name: string;
  organization_type: 'school' | 'ngo' | 'group' | 'other';
  description?: string;
  location?: string;
  country?: string;
  contact_email?: string;
  contact_phone?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: number;
  user_id: number;
  type: 'waste' | 'air' | 'water' | 'noise' | 'deforestation' | 'other';
  title: string;
  description?: string;
  location?: string;
  country?: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  image_url?: string;
  category?: string;
  confidence?: number;
  recyclable?: boolean;
  status: 'Open' | 'Investigating' | 'Verified' | 'Resolved';
  is_approved?: boolean;
  is_rejected?: boolean;
  assigned_to?: number;
  managed_by_user?: string;
  created_at: string;
  display_name?: string; // From JOIN
}

export interface WasteClassification {
  category: string;
  confidence: number;
  description: string;
  recyclable: boolean;
  disposal_tip: string;
}

export type InsertResult = ResultSetHeader;
export type DbResult<T = any[]> = T[];

export interface Tree {
  id: number;
  user_id: number;
  organization_id?: number;
  species: string;
  location: string;
  latitude?: number;
  longitude?: number;
  status: 'pending' | 'verified' | 'rejected';
  image_url?: string;
  notes?: string;
  estimated_co2_offset: number;
  verified_by?: number;
  verified_at?: string;
  created_at: string;
  user_name?: string; // joined
  org_name?: string; // joined
}

export interface TreeGrowth {
  id: number;
  tree_id: number;
  height_cm?: number;
  diameter_cm?: number;
  health_status: 'healthy' | 'stressed' | 'diseased' | 'dead';
  notes?: string;
  measured_by?: number;
  measured_at: string;
}

export interface Competition {
  id: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  target_trees: number;
  prize_description?: string;
  status: 'active' | 'completed' | 'cancelled';
  created_by: number;
  created_at: string;
  entry_count?: number;
}

export interface CompetitionEntry {
  id: number;
  competition_id: number;
  user_id: number;
  organization_id?: number;
  trees_planted: number;
  joined_at: string;
}

export interface TreeGroup {
  id: number;
  name: string;
  group_type: 'school' | 'ngo' | 'community' | 'other';
  description?: string;
  country?: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by?: number;
  approved_at?: string;
  created_at: string;
}

export interface EnvironmentalImpact {
  id: number;
  tree_id: number;
  estimated_co2_tons: number;
  biodiversity_score: number;
  water_saved_liters: number;
  country?: string;
  calculated_at: string;
}

