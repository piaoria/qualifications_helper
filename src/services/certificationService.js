// 자격증 / 시험일정 데이터 조회
import { with2027Schedules } from '../data/schedules-2027.mjs';
import { supabase } from './supabaseClient.js';
import { restoreBundledPin } from './pinService.js';
import { restoreBundledProgress } from './progressService.js';

// 활성 자격증 종목 목록
export const getCertifications = async () => {
  const { data, error } = await supabase
    .from('certifications')
    .select('*')
    .eq('is_active', true)
    .order('id');
  if (error) throw error;
  return data;
};

// 시험 일정 (종목명 포함, 필기시험일 빠른 순)
export const getExamSchedules = async () => {
  // 필요한 컬럼만 (raw JSONB 제외 — 용량 큼, 프런트 미사용)
  const { data, error } = await supabase
    .from('exam_schedules')
    .select(
      'id,round,year,source,written_apply_start,written_apply_end,written_exam_start,written_exam_end,written_result_date,practical_apply_start,practical_apply_end,practical_exam_start,practical_exam_end,final_result_date,certifications(name)'
    )
    .order('written_exam_start', { ascending: true });
  if (error) console.warn('시험 일정 서버 조회 실패. 수록된 공식 일정으로 표시합니다.', error);
  const schedules = with2027Schedules(data ?? []);
  for (const exam of schedules) {
    if (!exam.bundledId || exam.bundledOnly) continue;
    try {
      restoreBundledPin(exam.bundledId, exam.id);
      restoreBundledProgress(exam.bundledId, exam.id);
    } catch (error) {
      console.warn('일정 설정 복원 실패', error);
    }
  }
  return schedules;
};
