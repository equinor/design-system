/**
 * Runs a scan of the current page or the whole file: loads each page, splits
 * it into entries (top-level frames, the frames in sections, loose layers and
 * local components), collects the raw units and classifies them.
 */
import { NEW_COLLECTION_KEYS } from '../../mapping/inventory'
import { OLD_COLLECTION_KEYS, OLD_DENSITY_KEY } from '../../mapping/old-keys'
import { MAPPING_VERSION } from '../../mapping/version'
import { classifyUnits } from '../../scan/classify'
import { conversionRecords } from '../../scan/conversions'
import { buildInstanceTree } from '../../scan/instance-tree'
import type { ConversionSource } from '../../scan/conversions'
import { healthOf, summariseEntries, totalsOf } from '../../scan/summary'
import type { EntryMeta } from '../../scan/summary'
import type {
  BindingRecord,
  ComponentInstance,
  OldInstance,
  ScanSummary,
} from '../../scan/types'
import type { ScanMap, ScanProgress, Scope } from '../../shared/messages'
import { pagesToScan } from '../../shared/pages'
import type { FilePage } from '../../shared/pages'
import { Collector, explicitModes } from './collect'
import type { FoundInstance, Modes } from './collect'
import { ScanTracer } from './trace'
import { owningComponent } from '../apply/instance-texts'

export type ScanState = {
  summary: ScanSummary
  records: BindingRecord[]
  /**
   * The text style and colour of each Typography instance, for Convert on
   * the Typography tab (scan/conversions.ts). Kept apart from `records`, so
   * the health counts the instance's values once, as Inside instances,
   * until it is converted.
   */
  conversions: BindingRecord[]
  oldInstances: OldInstance[]
  /** Every outermost instance the scan read, for the instance list of a main component */
  instances: FoundInstance[]
}

const LOOSE_NAME = 'Loose layers'

/** What a scan covers, so the plugin can scan the same layers again after an apply. */
export type ScanTarget = {
  scope: Scope
  pageId: string
  /** The selected layers, for a scan of the selection */
  nodeIds: string[]
  /** For a scan of the file: the pages chosen in the page picker; every page when absent */
  pageIds?: string[]
}

/** The pages in the file, in the order of Figma's page list, for the page picker. */
export function filePages(): FilePage[] {
  return figma.root.children.map((page) => ({
    id: page.id,
    name: page.name,
    ...(page.isPageDivider ? { divider: true } : {}),
  }))
}

/**
 * The pages a scan of the file reads, in the file's order. Page dividers
 * are left out, as they hold nothing.
 */
export function pagesOfFile(pageIds?: string[]): PageNode[] {
  const chosen = pageIds && new Set(pageIds)
  return figma.root.children.filter(
    (page) => !page.isPageDivider && (!chosen || chosen.has(page.id)),
  )
}

/**
 * The scope as it is now: the current page and the current selection, and
 * for a scan of the file the pages that are not left out.
 */
export function currentTarget(scope: Scope, leftOut: string[]): ScanTarget {
  return {
    scope,
    pageId: figma.currentPage.id,
    nodeIds: figma.currentPage.selection.map((node) => node.id),
    ...(scope === 'file' ? { pageIds: pagesToScan(filePages(), leftOut) } : {}),
  }
}

export async function runScan(
  target: ScanTarget,
  onProgress: (progress: ScanProgress) => void,
  isCancelled: () => boolean,
  onMap: (pageIndex: number, map: ScanMap) => void = () => {},
): Promise<ScanState> {
  // Hidden layers inside instances are skipped when this is true, and a scan
  // must see them.
  figma.skipInvisibleInstanceChildren = false

  const { scope } = target
  const targetPage = await figma.getNodeByIdAsync(target.pageId)
  const scopePage = targetPage?.type === 'PAGE' ? targetPage : figma.currentPage
  const pages = scope === 'file' ? pagesOfFile(target.pageIds) : [scopePage]
  if (pages.length === 0) {
    throw new Error('Choose one or more pages to scan, then scan again.')
  }
  const selected: SceneNode[] = []
  if (scope === 'selection') {
    for (const id of target.nodeIds) {
      const node = await figma.getNodeByIdAsync(id)
      if (
        node &&
        !node.removed &&
        node.type !== 'PAGE' &&
        node.type !== 'DOCUMENT'
      ) {
        selected.push(node as SceneNode)
      }
    }
    if (selected.length === 0) {
      throw new Error('Select one or more frames, then scan again.')
    }
  }
  const entries: EntryMeta[] = []
  let pageIndex = 0

  // The map the window draws while the scan reads the page.
  const tracer: ScanTracer = new ScanTracer(
    () => collector.nodes,
    onProgress,
    onMap,
  )
  const collector = new Collector({
    densityKey: OLD_DENSITY_KEY,
    oldKeys: OLD_COLLECTION_KEYS,
    newKeys: new Set(NEW_COLLECTION_KEYS),
    onProgress: async () => {
      tracer.progress()
      // Gives the window a moment to draw and to send a cancel.
      await new Promise((resolve) => setTimeout(resolve, 0))
      return isCancelled()
    },
    onUnit: (node, unit) => tracer.unit(node, unit),
  })

  const addEntry = (
    meta: Omit<EntryMeta, 'pageId' | 'pageName'>,
    page: PageNode,
  ) => entries.push({ ...meta, pageId: page.id, pageName: page.name })

  async function collectNestedComponents(page: PageNode, sections: string[]) {
    while (collector.nestedComponents.length > 0) {
      const found = collector.nestedComponents.shift()
      if (!found) break
      addEntry(
        {
          id: found.node.id,
          kind: 'component',
          name: found.node.name,
          sections,
          nodeIds: [found.node.id],
        },
        page,
      )
      await collector.collectEntry(
        [found.node],
        found.node.id,
        found.modes,
        true,
      )
    }
  }

  /** Splits one layer on a page or in a section into its entry. Loose layers are gathered for the caller. */
  async function collectTopLevel(
    node: SceneNode,
    page: PageNode,
    sections: string[],
    modes: Modes,
    loose: SceneNode[],
  ) {
    if (node.type === 'SECTION') {
      await collectContainer(node, page, [...sections, node.name], {
        ...modes,
        ...explicitModes(node),
      })
    } else if (
      node.type === 'FRAME' ||
      node.type === 'COMPONENT' ||
      node.type === 'COMPONENT_SET'
    ) {
      const kind = node.type === 'FRAME' ? 'frame' : 'component'
      addEntry(
        { id: node.id, kind, name: node.name, sections, nodeIds: [node.id] },
        page,
      )
      tracer.tileStart(node.id)
      await collector.collectEntry([node], node.id, modes, kind === 'component')
      await collectNestedComponents(page, sections)
      tracer.tileDone(node.id)
    } else {
      loose.push(node)
    }
  }

  async function collectLoose(
    loose: SceneNode[],
    id: string,
    name: string,
    page: PageNode,
    sections: string[],
    modes: Modes,
  ) {
    if (loose.length === 0) return
    addEntry(
      {
        id,
        kind: 'loose',
        name,
        sections,
        nodeIds: loose.map((node) => node.id),
      },
      page,
    )
    // One layer at a time, which reads the same as all of them at once, so
    // the window can show which one is being read.
    for (const node of loose) {
      tracer.tileStart(node.id)
      await collector.collectEntry([node], id, modes)
      tracer.tileDone(node.id)
    }
    await collectNestedComponents(page, sections)
  }

  async function collectContainer(
    container: PageNode | SectionNode,
    page: PageNode,
    sections: string[],
    modes: Modes,
  ) {
    const loose: SceneNode[] = []
    for (const child of container.children) {
      await collectTopLevel(child, page, sections, modes, loose)
    }
    await collectLoose(
      loose,
      `loose:${container.id}`,
      LOOSE_NAME,
      page,
      sections,
      modes,
    )
  }

  /** Scans the selected layers, each as its own entry, with the sections and modes around it. */
  async function collectSelection(page: PageNode) {
    for (const node of selected) {
      const ancestors: BaseNode[] = []
      for (
        let parent = node.parent;
        parent && parent.type !== 'PAGE';
        parent = parent.parent
      ) {
        ancestors.unshift(parent)
      }
      const sections = ancestors
        .filter((ancestor) => ancestor.type === 'SECTION')
        .map((ancestor) => ancestor.name)
      const modes = explicitModes(page)
      for (const ancestor of ancestors)
        Object.assign(modes, explicitModes(ancestor))
      const loose: SceneNode[] = []
      const first = entries.length
      await collectTopLevel(node, page, sections, modes, loose)
      await collectLoose(loose, node.id, node.name, page, sections, modes)
      // A layer selected inside a main component is changed in every
      // instance of it, so its entry says which component it is in.
      const inside = ancestors.find(
        (ancestor) =>
          ancestor.type === 'COMPONENT_SET' || ancestor.type === 'COMPONENT',
      )
      if (inside) {
        for (const entry of entries.slice(first)) {
          entry.insideComponent = { id: inside.id, name: inside.name }
        }
      }
    }
  }

  for (const page of pages) {
    tracer.startPage(page.name, pageIndex, pages.length)
    await page.loadAsync()
    if (scope === 'selection') {
      tracer.mapPage(page.id, selected, true)
      await collectSelection(page)
    } else {
      tracer.mapPage(page.id, page.children, false)
      await collectContainer(page, page, [], explicitModes(page))
    }
    tracer.endPage()
    pageIndex += 1
  }

  const records = classifyUnits(collector.units)
  const oldInstances = await findOldInstances(collector, records)
  const conversions = conversionRecords(
    oldInstances.flatMap((instance): ConversionSource[] => {
      const found = collector.instances.get(instance.id)
      return instance.typography && instance.textId && found
        ? [{ ...instance, textId: instance.textId, path: found.path }]
        : []
    }),
    collector.units,
  )
  for (const entry of entries)
    entry.changed = collector.changed.get(entry.id) ?? 0
  await countInstances(entries, records)
  const summaries = summariseEntries(entries, records, oldInstances)
  const totals = totalsOf(summaries)

  return {
    summary: {
      scope,
      scannedAt: new Date().toISOString(),
      mappingVersion: MAPPING_VERSION,
      pages: pages.map((page) => ({ id: page.id, name: page.name })),
      nodesScanned: collector.nodes,
      totals,
      health: healthOf(totals),
      entries: summaries,
    },
    records,
    conversions,
    oldInstances,
    instances: [...collector.instances.values()],
  }
}

/**
 * Counts the instances of each local component that still uses legacy
 * variables, and of the component around a selected layer inside one, since
 * changing the main component changes all of them. Only those components are
 * counted, because finding instances can load every page.
 */
async function countInstances(
  entries: EntryMeta[],
  records: BindingRecord[],
): Promise<void> {
  const legacy = new Set(
    records
      .filter((record) =>
        ['sure', 'check', 'byHand', 'none', 'indirect', 'inInstance'].includes(
          record.category,
        ),
      )
      .map((record) => record.entryId),
  )
  for (const entry of entries) {
    const componentId =
      entry.kind === 'component' ? entry.id : entry.insideComponent?.id
    if (!componentId || !legacy.has(entry.id)) continue
    const node = await figma.getNodeByIdAsync(componentId)
    const components =
      node?.type === 'COMPONENT_SET'
        ? node.children.filter(
            (child): child is ComponentNode => child.type === 'COMPONENT',
          )
        : node?.type === 'COMPONENT'
          ? [node]
          : []
    let count = 0
    for (const component of components) {
      count += (await component.getInstancesAsync().catch(() => [])).length
    }
    entry.instanceCount = count
  }
}

/** The legacy EDS Typography component, a text in a component. */
export function isTypographyComponent(name: string): boolean {
  return /^typography$/i.test(name.trim())
}

/** The main component of an instance, or its component set, as the window shows it. */
function mainComponentInfo(
  main: ComponentNode,
): NonNullable<OldInstance['mainComponent']> {
  const set = main.parent?.type === 'COMPONENT_SET' ? main.parent : null
  return {
    name: set ? set.name : main.name,
    key: set ? set.key : main.key,
    remote: main.remote,
    ...(main.remote ? {} : { id: set ? set.id : main.id }),
  }
}

/**
 * Every instance directly in a main component (not inside another
 * instance), with its main component and how many legacy values it
 * overrides and takes from its main component. Read when the component's
 * inspector opens, since looking up main components costs a little.
 */
export async function componentInstances(
  instances: FoundInstance[],
  records: BindingRecord[],
  entryId: string,
): Promise<ComponentInstance[]> {
  const result: ComponentInstance[] = []
  for (const found of instances) {
    if (found.entryId !== entryId) continue
    let overridden = 0
    let fromMain = 0
    for (const record of records) {
      if (record.instanceId !== found.id) continue
      if (record.category === 'inInstance') fromMain += 1
      else if (
        record.override &&
        record.category !== 'migrated' &&
        record.category !== 'other'
      ) {
        overridden += 1
      }
    }
    const node = await figma.getNodeByIdAsync(found.id)
    const main =
      node?.type === 'INSTANCE'
        ? await node.getMainComponentAsync().catch(() => null)
        : null
    result.push({
      id: found.id,
      name: found.name,
      path: found.path,
      ...(main ? { mainComponent: mainComponentInfo(main) } : {}),
      overridden,
      fromMain,
    })
  }
  return result
}

async function findOldInstances(
  collector: Collector,
  records: BindingRecord[],
): Promise<OldInstance[]> {
  const byInstance = new Map<string, BindingRecord[]>()
  for (const record of records) {
    if (record.category === 'inInstance' && record.instanceId) {
      const list = byInstance.get(record.instanceId) ?? []
      list.push(record)
      byInstance.set(record.instanceId, list)
    }
  }
  const result: OldInstance[] = []
  for (const [id, own] of byInstance) {
    const found = collector.instances.get(id)
    if (!found) continue
    const instance: OldInstance = {
      id: found.id,
      name: found.name,
      entryId: found.entryId,
      count: own.length,
      ...(found.step.hidden ? { hidden: true as const } : {}),
      ...(found.within ? { within: found.within } : {}),
      tree: buildInstanceTree(found.step, own),
    }
    const node = await figma.getNodeByIdAsync(id)
    if (node?.type === 'INSTANCE') {
      const main = await node.getMainComponentAsync()
      if (main) {
        instance.mainComponent = mainComponentInfo(main)
        if (isTypographyComponent(instance.mainComponent.name)) {
          instance.typography = true
          // Convert replaces the first text in the instance, so its units
          // give the conversion's text style and colour.
          const text = node.findOne((child) => child.type === 'TEXT')
          if (text?.type === 'TEXT') {
            instance.text = text.characters.slice(0, 60)
            instance.textId = text.id
          }
          const component = owningComponent(node)
          if (component) {
            const set =
              component.parent?.type === 'COMPONENT_SET'
                ? component.parent
                : null
            instance.inComponent = {
              id: component.id,
              name: set ? `${set.name} (${component.name})` : component.name,
            }
          }
        }
      }
    }
    result.push(instance)
  }
  return result
}

/**
 * How many instances each main component with a Typography instance in it
 * has, by component id. Converting such a Typography instance carries the
 * text of every one of them across, which the Typography tab says before
 * converting. Counted when the tab asks, since finding instances can load
 * every page.
 */
export async function typographyComponentCounts(
  oldInstances: OldInstance[],
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  for (const instance of oldInstances) {
    const id = instance.inComponent?.id
    if (!id || id in counts) continue
    const node = await figma.getNodeByIdAsync(id)
    counts[id] =
      node?.type === 'COMPONENT'
        ? (await node.getInstancesAsync().catch(() => [])).length
        : 0
  }
  return counts
}
