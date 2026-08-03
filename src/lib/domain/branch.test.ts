import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  canAccessBranch,
  canDeactivateBranch,
  requiresBranchSelection,
  resolveActiveBranch,
} from './branch'
import { branchId, branchIds } from './generators'

describe('branch — exemplos', () => {
  it('com uma única filial, não exige seleção', () => {
    // RF-58 e RN-47. É a regra que protege a adoção: a escola tem uma filial
    // hoje, e o recurso não pode acrescentar uma etapa à operação diária.
    expect(requiresBranchSelection(['b1'])).toBe(false)
  })

  it('com mais de uma filial, exige seleção', () => {
    expect(requiresBranchSelection(['b1', 'b2'])).toBe(true)
  })

  it('resolve a filial única sem precisar de escolha', () => {
    expect(resolveActiveBranch(['b1'])).toBe('b1')
  })

  it('respeita a filial escolhida quando o usuário a alcança', () => {
    expect(resolveActiveBranch(['b1', 'b2'], 'b2')).toBe('b2')
  })

  it('cai na primeira permitida quando a escolha é inválida', () => {
    // O usuário não deve ficar travado porque um identificador antigo
    // ficou guardado na sessão.
    expect(resolveActiveBranch(['b1', 'b2'], 'b9')).toBe('b1')
  })

  it('devolve null quando o usuário não tem filial alguma', () => {
    // A RN-50 impede que isso aconteça; a função não presume que a regra
    // foi respeitada.
    expect(resolveActiveBranch([])).toBeNull()
  })

  it('nega acesso a filial fora do vínculo', () => {
    expect(canAccessBranch(['b1', 'b2'], 'b3')).toBe(false)
    expect(canAccessBranch(['b1', 'b2'], 'b1')).toBe(true)
  })

  it('impede inativar a última filial ativa', () => {
    // RN-48: sem filial, todo dado operacional ficaria órfão.
    expect(canDeactivateBranch(1)).toBe(false)
    expect(canDeactivateBranch(2)).toBe(true)
  })
})

describe('branch — propriedades (PBT-03)', () => {
  it('a filial ativa resolvida sempre pertence às filiais do usuário', () => {
    // Invariante central do INV-08: nenhuma operação acontece numa filial
    // que o usuário não alcança.
    fc.assert(
      fc.property(branchIds(), fc.option(branchId(), { nil: undefined }), (allowed, chosen) => {
        const active = resolveActiveBranch(allowed, chosen)
        expect(active).not.toBeNull()
        expect(allowed).toContain(active as string)
      }),
    )
  })

  it('com uma única filial, a resolução ignora qualquer escolha', () => {
    // Garante que o comportamento com uma filial é idêntico ao de um sistema
    // sem escopo de filial — mesmo que a sessão carregue um valor antigo.
    fc.assert(
      fc.property(branchId(), fc.option(branchId(), { nil: undefined }), (only, chosen) => {
        expect(resolveActiveBranch([only], chosen)).toBe(only)
        expect(requiresBranchSelection([only])).toBe(false)
      }),
    )
  })

  it('canAccessBranch concorda com a lista de vínculos', () => {
    fc.assert(
      fc.property(branchIds(), branchId(), (allowed, target) => {
        expect(canAccessBranch(allowed, target)).toBe(allowed.includes(target))
      }),
    )
  })

  it('toda filial vinculada é acessível', () => {
    fc.assert(
      fc.property(branchIds(), (allowed) => {
        for (const id of allowed) {
          expect(canAccessBranch(allowed, id)).toBe(true)
        }
      }),
    )
  })

  it('a seleção só é exigida quando há mais de uma filial', () => {
    fc.assert(
      fc.property(branchIds(), (allowed) => {
        expect(requiresBranchSelection(allowed)).toBe(allowed.length > 1)
      }),
    )
  })

  it('a inativação só é permitida quando restar ao menos uma filial ativa', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 20 }), (count) => {
        expect(canDeactivateBranch(count)).toBe(count > 1)
      }),
    )
  })
})
