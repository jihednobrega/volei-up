/**
 * Fusão da chamada por dia numa lista só de alunos — US-13, US-19.
 *
 * `findStudentsInClassOnDay` devolve um `findMany` por dia de treino da
 * turma. Um aluno matriculado em mais de um dia aparece em mais de uma
 * dessas listas — a fusão existe para que ele apareça **uma vez** na tela,
 * com os dias em que treina como atributo, não como seção repetida.
 *
 * Camada de domínio: função pura, sem E/S.
 */

import type { Weekday } from '@prisma/client'

export interface TeacherRosterStudent {
  readonly id: string
  readonly name: string
  /** Dias, dentre os da turma, em que este aluno treina. Nunca vazio. */
  readonly days: readonly Weekday[]
}

/** Projeção mínima de aluno que a fusão consome. */
export interface RosterCandidate {
  readonly id: string
  readonly name: string
}

/**
 * Funde a chamada de vários dias numa lista deduplicada por aluno.
 *
 * Ordenada por nome — é como o professor procura alguém numa lista, não pela
 * ordem em que os dias foram consultados.
 */
export function mergeRosterByDay(
  rosters: readonly (readonly [Weekday, readonly RosterCandidate[]])[],
): readonly TeacherRosterStudent[] {
  const byId = new Map<string, { name: string; days: Weekday[] }>()

  for (const [day, students] of rosters) {
    for (const student of students) {
      const entry = byId.get(student.id)
      if (entry === undefined) {
        byId.set(student.id, { name: student.name, days: [day] })
      } else {
        entry.days.push(day)
      }
    }
  }

  return [...byId.entries()]
    .map(([id, { name, days }]) => ({ id, name, days }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}
