import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { teraboxLink, TERA_PROVIDER_COUNT } from '@/lib/teraboxLink';
import { loadTeraApis } from '@/lib/teraApiSources';

const EMPTY = { phase: 'idle', provider: 0, cycle: 1, files: [], selectedName: '', message: '', total: TERA_PROVIDER_COUNT };

export default function useTeraBox(link) {
  const [state, setState] = useState(EMPTY);
  const controller = useRef(null);
  useEffect(() => {
    const c = { generation: 0, busy: false, stopped: false, timer: null, provider: 0, cycle: 1, name: '', position: 0, sameTries: 0, total: TERA_PROVIDER_COUNT };
    controller.current = c;
    let url;
    if (!link) { setState(EMPTY); return; }
    try { url = teraboxLink(link); }
    catch (error) { setState({ ...EMPTY, phase: 'error', message: error.message }); return; }
    const active = (generation) => !c.stopped && c.generation === generation;
    const attempt = async (provider, cycle, generation, race) => {
      if (!active(generation)) return;
      c.provider = provider; c.cycle = cycle; c.busy = true;
      setState((previous) => ({ ...previous, phase: 'resolving', provider, cycle, files: [], message: race ? 'Finding the fastest working source…' : `Trying API ${provider + 1}…` }));
      try {
        const response = await base44.functions.invoke('teraboxResolve', race ? { url } : { url, provider });
        if (!active(generation)) return;
        const result = response.data;
        const used = Number.isInteger(result?.provider) ? result.provider : provider;
        if (result?.ok && result.files?.length && (!c.name || result.files.some((file) => file.name === c.name))) {
          c.busy = false;
          c.provider = used;
          c.name = c.name || result.files[0].name;
          setState({ phase: 'ready', provider: used, cycle, files: result.files, selectedName: c.name, message: '', total: c.total });
          return;
        }
      } catch {
        if (!active(generation)) return;
      }
      c.next();
    };
    c.next = () => {
      if (c.stopped) return;
      c.sameTries = 0;
      clearTimeout(c.timer);
      const generation = ++c.generation;
      const wrapped = c.provider === c.total - 1;
      const provider = (c.provider + 1) % c.total;
      const cycle = c.cycle + (wrapped ? 1 : 0);
      c.busy = true;
      setState((previous) => ({ ...previous, files: [], total: c.total, phase: wrapped ? 'cooldown' : 'resolving', message: wrapped ? `All ${c.total} sources failed. Retrying from API 1 in 15 seconds…` : `Source unavailable. Switching to API ${provider + 1}…` }));
      c.timer = setTimeout(() => attempt(provider, cycle, generation), wrapped ? 15000 : 750);
    };
    // Playback fail hua to pehle usi API se naya link, phir hi agla API
    c.refresh = () => {
      clearTimeout(c.timer);
      attempt(c.provider, c.cycle, ++c.generation, false);
    };
    c.retry = () => {
      clearTimeout(c.timer);
      c.stopped = false;
      c.sameTries = 0;
      attempt(0, 1, ++c.generation, true);
    };
    c.stop = () => {
      c.stopped = true; c.generation++;
      clearTimeout(c.timer);
      setState((previous) => ({ ...previous, phase: 'stopped', files: [], message: 'Playback and automatic retries stopped.' }));
    };
    c.retry();
    // Admin panel se on ki hui APIs ka count — na mile to built-in 7
    loadTeraApis().then((total) => {
      if (c.stopped) return;
      c.total = Math.max(1, total || TERA_PROVIDER_COUNT);
      setState((previous) => ({ ...previous, total: c.total }));
    });
    return () => { c.stopped = true; c.generation++; clearTimeout(c.timer); };
  }, [link]);

  const fail = useCallback(() => {
    const c = controller.current;
    if (!c || c.stopped || c.busy) return;
    if ((c.sameTries || 0) < 1) {
      c.sameTries = 1;
      c.refresh?.();
      return;
    }
    c.sameTries = 0;
    c.next?.();
  }, []);
  const retry = useCallback(() => controller.current?.retry?.(), []);
  const stop = useCallback(() => controller.current?.stop?.(), []);
  const select = useCallback((name) => {
    if (!controller.current) return;
    controller.current.name = name;
    controller.current.position = 0;
    setState((previous) => ({ ...previous, selectedName: name }));
  }, []);
  const progress = useCallback((position) => { if (controller.current) controller.current.position = position; }, []);
  const getPosition = useCallback(() => controller.current?.position || 0, []);
  return { ...state, file: state.files.find((file) => file.name === state.selectedName), fail, retry, stop, select, progress, getPosition };
}