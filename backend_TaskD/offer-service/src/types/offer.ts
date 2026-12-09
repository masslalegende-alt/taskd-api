export interface Skill {
  id: string;
  name: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
}

export interface Money {
  currency: string;
  min: number;
  max: number;
}

export interface Task {
  id: string;
  offer_id: string;
  name: string;
  description: string;
  deadline: string;
  status: string;
  required_level?: string;
  budget?: Money;
  places_count: number;
  places_left: number;
  skills: Skill[];
  attachments: Attachment[];
  has_quiz: boolean;
  applications_count: number;
}

export interface OfferSummary {
  id: string;
  name: string;
  description?: string;
  status: 'draft' | 'pending' | 'in_progress' | 'completed';
  budget: Money;
  skills: Skill[];
  nearest_deadline: string | null;
  tasks_count: number;
  applications_count: number;
  created_at: string;
}

export interface Offer extends OfferSummary {
  available_tasks_count: number;
  budget_warning: boolean;
  tasks?: Task[];
}

export interface QuizOption {
  label: string;
  is_correct: boolean;
}

export interface QuizQuestion {
  statement: string;
  duration_seconds: number;
  options: QuizOption[];
}

export interface Quiz {
  id: string;
  title: string;
  locked: boolean;
  questions: QuizQuestion[];
}

export interface Review {
  author_name: string;
  author_function: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface OfferStats {
  average_rating: number | null;
  reviews_count: number;
  reviews: Review[];
}

export interface ProfileCounters {
  completed_tasks_count: number;
  recommendations_count: number;
  hours_worked: number;
}

export interface OpenTaskSummary {
  id: string;
  name: string;
  description: string;
  skills: Skill[];
  budget: Money;
  deadline: string;
  delegator_name: string;
  already_applied: boolean;
}

export interface OpenTaskDetail extends OpenTaskSummary {
  required_level?: string;
  places_left: number;
  attachments: Attachment[];
  has_quiz: boolean;
  quiz_questions_count: number;
  delegator_average_rating: number | null;
  delegator_reviews_count: number;
  delegator_reviews: Review[];
}

export interface Candidate {
  user_id: string;
  full_name: string;
  title: string;
  avatar_url: string | null;
  average_rating: number | null;
  reviews_count: number;
  bio_excerpt: string;
}

export interface Application {
  id: string;
  task_id: string;
  status: string;
  motivation_message: string | null;
  applied_at: string;
  quiz_score: number | null;
  agreed_amount: number | null;
  respond_before: string | null;
  candidate: Candidate;
}

export interface QuizAttempt {
  id: string;
  task_id: string;
  questions_count: number;
  started_at: string;
  expires_at: string;
}

export interface QuizQuestionPublic {
  id: string;
  position: number;
  statement: string;
  options: { id: string; label: string }[];
}

export interface QuizResult {
  score: number;
  threshold: number;
}

export interface AttemptState {
  completed: boolean;
  current_index: number;
  questions_count: number;
  expires_at: string;
  question: QuizQuestionPublic | null;
  result: QuizResult | null;
}

export interface QuizAttemptSummary {
  id: string;
  task_name: string;
  offer_name: string;
  status: 'to_take' | 'completed' | 'expired';
  score: number | null;
  date: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
}
