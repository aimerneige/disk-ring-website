import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyLayoutPreset,
  createDefaultDocument,
  DISC_PRESETS,
  type DiscDocument,
  type DiscPresetId,
  type LayoutPresetId,
  type PhotoItem,
} from './model';
import { generateSamplePhotos } from './samples';

const MAX_HISTORY = 40;

function cloneDoc(doc: DiscDocument): DiscDocument {
  return {
    photos: doc.photos.map((p) => ({ ...p })),
    layout: { ...doc.layout },
    disc: { ...doc.disc },
    style: { ...doc.style },
    exportConfig: { ...doc.exportConfig },
  };
}

function loadImageDimensions(url: string): Promise<{ width: number; height: number; img: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve({ width: img.naturalWidth || 480, height: img.naturalHeight || 480, img });
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

export type CardEditMode = 'move' | 'crop';

interface DiscStoreValue {
  doc: DiscDocument;
  imageMap: Map<string, HTMLImageElement>;
  imagesVersion: number;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  cardEditMode: CardEditMode;
  setCardEditMode: (mode: CardEditMode) => void;
  showGuides: boolean;
  setShowGuides: React.Dispatch<React.SetStateAction<boolean>>;
  spinning: boolean;
  setSpinning: React.Dispatch<React.SetStateAction<boolean>>;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  updateDoc: (updater: (prev: DiscDocument) => DiscDocument, recordHistory?: boolean) => void;
  commitHistorySnapshot: () => void;
  addFiles: (files: File[]) => Promise<number>;
  loadSamples: () => Promise<void>;
  removePhoto: (id: string) => void;
  duplicatePhoto: (id: string) => void;
  movePhoto: (id: string, delta: number) => void;
  reorderPhoto: (fromIdx: number, toIdx: number) => void;
  updatePhoto: (id: string, patch: Partial<PhotoItem>, recordHistory?: boolean) => void;
  resetPhotoTweaks: (id?: string) => void;
  shufflePhotos: () => void;
  reScatter: () => void;
  clearAllPhotos: () => void;
  selectLayoutPreset: (preset: LayoutPresetId) => void;
  selectDiscPreset: (preset: DiscPresetId) => void;
}

const DiscStoreContext = createContext<DiscStoreValue | null>(null);

export function DiscStoreProvider({ children }: { children: React.ReactNode }) {
  const [doc, setDoc] = useState<DiscDocument>(() => createDefaultDocument());
  const [past, setPast] = useState<DiscDocument[]>([]);
  const [future, setFuture] = useState<DiscDocument[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cardEditMode, setCardEditMode] = useState<CardEditMode>('move');
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [imagesVersion, setImagesVersion] = useState(0);

  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const docRef = useRef(doc);
  docRef.current = doc;
  const dragBaselineRef = useRef<DiscDocument | null>(null);

  // Sync HTMLImageElements whenever photo list changes
  useEffect(() => {
    let cancelled = false;
    const map = imageMapRef.current;
    const missing = doc.photos.filter((p) => !map.has(p.id));
    if (missing.length === 0) return;

    Promise.allSettled(
      missing.map(async (p) => {
        const { img } = await loadImageDimensions(p.url);
        map.set(p.id, img);
      }),
    ).then(() => {
      if (!cancelled) setImagesVersion((v) => v + 1);
    });

    return () => {
      cancelled = true;
    };
  }, [doc.photos]);

  // Clear selection if selected photo no longer exists
  useEffect(() => {
    if (selectedId && !doc.photos.some((p) => p.id === selectedId)) {
      setSelectedId(null);
      setCardEditMode('move');
    }
  }, [doc.photos, selectedId]);

  const pushPast = useCallback((snapshot: DiscDocument) => {
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDoc(snapshot)]);
    setFuture([]);
  }, []);

  const updateDoc = useCallback(
    (updater: (prev: DiscDocument) => DiscDocument, recordHistory = true) => {
      setDoc((prev) => {
        if (recordHistory) {
          pushPast(prev);
          dragBaselineRef.current = null;
        } else if (!dragBaselineRef.current) {
          dragBaselineRef.current = cloneDoc(prev);
        }
        return updater(prev);
      });
    },
    [pushPast],
  );

  const commitHistorySnapshot = useCallback(() => {
    if (dragBaselineRef.current) {
      pushPast(dragBaselineRef.current);
      dragBaselineRef.current = null;
    }
  }, [pushPast]);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [cloneDoc(docRef.current), ...f.slice(0, MAX_HISTORY - 1)]);
      setDoc(cloneDoc(previous));
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDoc(docRef.current)]);
      setDoc(cloneDoc(next));
      return prevFuture.slice(1);
    });
  }, []);

  const addFiles = useCallback(
    async (files: File[]): Promise<number> => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return 0;

      const loaded: PhotoItem[] = [];
      for (const file of imageFiles) {
        const url = URL.createObjectURL(file);
        try {
          const { width, height, img } = await loadImageDimensions(url);
          const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          imageMapRef.current.set(id, img);
          loaded.push({
            id,
            name: file.name.replace(/\.[^.]+$/, '') || 'Photo',
            url,
            width,
            height,
            dx: 0,
            dy: 0,
            dRot: 0,
            dScale: 1,
            cropX: 0,
            cropY: 0,
            cropZoom: 1,
          });
        } catch {
          URL.revokeObjectURL(url);
        }
      }

      if (loaded.length > 0) {
        updateDoc((prev) => ({ ...prev, photos: [...prev.photos, ...loaded] }), true);
        setImagesVersion((v) => v + 1);
      }
      return loaded.length;
    },
    [updateDoc],
  );

  const loadSamples = useCallback(async () => {
    const samples = generateSamplePhotos();
    await Promise.all(
      samples.map(async (s) => {
        const { img } = await loadImageDimensions(s.url);
        imageMapRef.current.set(s.id, img);
      }),
    );
    updateDoc((prev) => ({ ...prev, photos: samples }), true);
    setSelectedId(null);
    setImagesVersion((v) => v + 1);
  }, [updateDoc]);

  const removePhoto = useCallback(
    (id: string) => {
      updateDoc((prev) => ({ ...prev, photos: prev.photos.filter((p) => p.id !== id) }), true);
    },
    [updateDoc],
  );

  const duplicatePhoto = useCallback(
    (id: string) => {
      updateDoc((prev) => {
        const idx = prev.photos.findIndex((p) => p.id === id);
        if (idx < 0) return prev;
        const src = prev.photos[idx];
        const copyId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const existingImg = imageMapRef.current.get(src.id);
        if (existingImg) imageMapRef.current.set(copyId, existingImg);
        const copy: PhotoItem = { ...src, id: copyId, dx: 0, dy: 0, dRot: 0 };
        const nextPhotos = [...prev.photos];
        nextPhotos.splice(idx + 1, 0, copy);
        return { ...prev, photos: nextPhotos };
      }, true);
    },
    [updateDoc],
  );

  const movePhoto = useCallback(
    (id: string, delta: number) => {
      updateDoc((prev) => {
        const idx = prev.photos.findIndex((p) => p.id === id);
        if (idx < 0) return prev;
        const target = (idx + delta + prev.photos.length) % prev.photos.length;
        const next = [...prev.photos];
        const [item] = next.splice(idx, 1);
        next.splice(target, 0, item);
        return { ...prev, photos: next };
      }, true);
    },
    [updateDoc],
  );

  const reorderPhoto = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (fromIdx === toIdx) return;
      updateDoc((prev) => {
        const next = [...prev.photos];
        const [moved] = next.splice(fromIdx, 1);
        if (!moved) return prev;
        next.splice(toIdx, 0, moved);
        return { ...prev, photos: next };
      }, true);
    },
    [updateDoc],
  );

  const updatePhoto = useCallback(
    (id: string, patch: Partial<PhotoItem>, recordHistory = false) => {
      updateDoc(
        (prev) => ({
          ...prev,
          photos: prev.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }),
        recordHistory,
      );
    },
    [updateDoc],
  );

  const resetPhotoTweaks = useCallback(
    (id?: string) => {
      updateDoc(
        (prev) => ({
          ...prev,
          photos: prev.photos.map((p) =>
            !id || p.id === id
              ? { ...p, dx: 0, dy: 0, dRot: 0, dScale: 1, cropX: 0, cropY: 0, cropZoom: 1 }
              : p,
          ),
        }),
        true,
      );
    },
    [updateDoc],
  );

  const shufflePhotos = useCallback(() => {
    updateDoc((prev) => {
      const next = [...prev.photos];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return { ...prev, photos: next };
    }, true);
  }, [updateDoc]);

  const reScatter = useCallback(() => {
    updateDoc(
      (prev) => ({
        ...prev,
        layout: { ...prev.layout, seed: Math.floor(Math.random() * 99999) + 1 },
      }),
      true,
    );
  }, [updateDoc]);

  const clearAllPhotos = useCallback(() => {
    updateDoc((prev) => ({ ...prev, photos: [] }), true);
    setSelectedId(null);
  }, [updateDoc]);

  const selectLayoutPreset = useCallback(
    (preset: LayoutPresetId) => {
      updateDoc((prev) => applyLayoutPreset(prev, preset), true);
    },
    [updateDoc],
  );

  const selectDiscPreset = useCallback(
    (preset: DiscPresetId) => {
      updateDoc((prev) => {
        if (preset === 'custom') {
          return { ...prev, disc: { ...prev.disc, preset: 'custom' } };
        }
        const spec = DISC_PRESETS[preset];
        const midR = (spec.innerRatio + spec.outerRatio) / 2;
        return {
          ...prev,
          layout: { ...prev.layout, ringRadius: Number(midR.toFixed(2)) },
          disc: {
            ...prev.disc,
            preset,
            innerRatio: spec.innerRatio,
            outerRatio: spec.outerRatio,
            holeRatio: spec.holeRatio,
          },
        };
      }, true);
    },
    [updateDoc],
  );

  const value = useMemo<DiscStoreValue>(
    () => ({
      doc,
      imageMap: imageMapRef.current,
      imagesVersion,
      selectedId,
      setSelectedId,
      cardEditMode,
      setCardEditMode,
      showGuides,
      setShowGuides,
      spinning,
      setSpinning,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      undo,
      redo,
      updateDoc,
      commitHistorySnapshot,
      addFiles,
      loadSamples,
      removePhoto,
      duplicatePhoto,
      movePhoto,
      reorderPhoto,
      updatePhoto,
      resetPhotoTweaks,
      shufflePhotos,
      reScatter,
      clearAllPhotos,
      selectLayoutPreset,
      selectDiscPreset,
    }),
    [
      doc,
      imagesVersion,
      selectedId,
      cardEditMode,
      showGuides,
      spinning,
      past.length,
      future.length,
      undo,
      redo,
      updateDoc,
      commitHistorySnapshot,
      addFiles,
      loadSamples,
      removePhoto,
      duplicatePhoto,
      movePhoto,
      reorderPhoto,
      updatePhoto,
      resetPhotoTweaks,
      shufflePhotos,
      reScatter,
      clearAllPhotos,
      selectLayoutPreset,
      selectDiscPreset,
    ],
  );

  return <DiscStoreContext.Provider value={value}>{children}</DiscStoreContext.Provider>;
}

export function useDiscStore() {
  const ctx = useContext(DiscStoreContext);
  if (!ctx) throw new Error('useDiscStore must be used inside DiscStoreProvider');
  return ctx;
}
