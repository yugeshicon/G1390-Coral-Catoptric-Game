/* ==========================================================================
   Coral Catoptric — Pointer, Touch, Drag & Keyboard Input
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  function createInput(canvas, renderer, store, game, ui) {
    let attached = false;
    const DRAG_THRESHOLD = 8;

    function getCanvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    function findPieceAt(cell) {
      if (!cell) return null;
      return store.state.pieces.find((p) => p.x === cell.x && p.y === cell.y) || null;
    }

    function isValidDropSocket(cell, pieceId) {
      if (!cell) return false;
      const piece = store.state.pieces.find((p) => p.id === pieceId);
      if (piece && piece.fromStock) {
        return !game.isCellOccupied(cell.x, cell.y);
      }
      const isSocket = (store.state.sockets || []).some((s) => s.x === cell.x && s.y === cell.y);
      if (!isSocket) return false;
      const occupied = store.state.pieces.some((p) => p.id !== pieceId && p.x === cell.x && p.y === cell.y);
      return !occupied;
    }

    function updateGhostPreview(cell) {
      const st = store.state;
      if (!st.level || st.paused || st.levelWon) {
        st.ghostPreview = null;
        return;
      }
      // Case 1: dragging an existing movable piece
      if (st.drag && st.drag.active && st.drag.validCell) {
        const tc = st.drag.validCell;
        const temp = st.pieces.map((p) =>
          p.id === st.drag.pieceId ? { ...p, x: tc.x, y: tc.y } : p
        );
        st.ghostPreview = {
          gx: tc.x,
          gy: tc.y,
          optics: CC.Optics.traceLevel(st.level, temp, { maxSegments: 140 })
        };
        return;
      }
      // Case 2: hovering an empty tile with a stock piece armed
      if (st.selectedStockType && cell && !game.isCellOccupied(cell.x, cell.y)) {
        const temp = st.pieces.concat([{
          id: "__preview__",
          type: st.selectedStockType,
          x: cell.x,
          y: cell.y,
          orient: 3,
          rotatable: true,
          movable: true
        }]);
        st.ghostPreview = {
          gx: cell.x,
          gy: cell.y,
          type: st.selectedStockType,
          orient: 3,
          optics: CC.Optics.traceLevel(st.level, temp, { maxSegments: 140 })
        };
        return;
      }
      st.ghostPreview = null;
    }

    function isActivePlay() {
      return store.state.screen === "playing" || store.state.screen === "endless";
    }

    function updateCursor(cell) {
      const st = store.state;
      if (!isActivePlay() || st.paused) {
        canvas.style.cursor = "default";
        return;
      }
      if (st.drag && st.drag.active) {
        canvas.style.cursor = "grabbing";
        return;
      }
      const p = findPieceAt(cell);
      if (!p) {
        canvas.style.cursor = "default";
      } else if (p.movable) {
        canvas.style.cursor = "grab";
      } else if (p.rotatable) {
        canvas.style.cursor = "pointer";
      } else {
        canvas.style.cursor = "default";
      }
    }

    function onPointerDown(e) {
      game.unlockAudio();
      const st = store.state;
      if (!isActivePlay() || st.paused || st.levelWon) return;

      const pt = getCanvasPoint(e);
      const cell = renderer.screenToCell(pt.x, pt.y);
      st.hoverCell = cell;

      // Right-click rotates CCW immediately
      if (e.button === 2) {
        const piece = findPieceAt(cell);
        if (piece && piece.rotatable) {
          st.selectedPieceId = piece.id;
          game.rotatePiece(piece.id, -1);
          ui.syncHUD();
        }
        return;
      }

      if (e.button !== 0 && e.pointerType === "mouse") return;

      const piece = findPieceAt(cell);
      if (!piece) {
        if (st.selectedStockType && cell && e.button === 0) {
          game.placeStockPiece(st.selectedStockType, cell.x, cell.y);
          return;
        }
        st.selectedPieceId = null;
        ui.syncHUD();
        return;
      }

      st.selectedPieceId = piece.id;
      ui.syncHUD();

      st.drag = {
        pointerId: e.pointerId,
        pieceId: piece.id,
        startX: pt.x,
        startY: pt.y,
        curX: pt.x,
        curY: pt.y,
        shiftKey: e.shiftKey,
        active: false,
        validCell: null,
        movable: !!piece.movable
      };

      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    }

    function onPointerMove(e) {
      const st = store.state;
      if (!isActivePlay()) return;
      const pt = getCanvasPoint(e);
      // Gentle upward lift on touch screens so the player's finger never hides the piece or target
      const touchLift = e.pointerType === "touch" && st.drag && st.drag.active ? -36 : 0;
      const cell = renderer.screenToCell(pt.x, pt.y + touchLift);
      st.hoverCell = cell;

      if (st.drag && st.drag.pointerId === e.pointerId) {
        st.drag.curX = pt.x;
        st.drag.curY = pt.y + touchLift;
        const dist = Math.hypot(pt.x - st.drag.startX, pt.y - st.drag.startY);
        if (st.drag.movable && dist > DRAG_THRESHOLD) {
          st.drag.active = true;
          st.drag.validCell = isValidDropSocket(cell, st.drag.pieceId) ? cell : null;
        }
      }

      updateGhostPreview(cell);
      updateCursor(cell);
    }

    function onPointerUp(e) {
      const st = store.state;
      if (!st.drag || st.drag.pointerId !== e.pointerId) return;
      const drag = st.drag;
      st.drag = null;
      st.ghostPreview = null;

      if (canvas.releasePointerCapture) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }

      const pt = getCanvasPoint(e);
      const touchLift = e.pointerType === "touch" && drag.active ? -36 : 0;
      const cell = renderer.screenToCell(pt.x, pt.y + touchLift);

      if (drag.active) {
        const piece = st.pieces.find((p) => p.id === drag.pieceId);
        if (piece && cell && isValidDropSocket(cell, drag.pieceId)) {
          if (cell.x !== piece.x || cell.y !== piece.y) {
            game.movePiece(piece.id, cell.x, cell.y);
          }
        } else if (piece && cell && (cell.x !== piece.x || cell.y !== piece.y)) {
          game.playInvalidMove();
          ui.showToast("Drop pearl pieces on a dashed socket");
        }
      } else {
        // Click / Tap rotates piece
        const piece = st.pieces.find((p) => p.id === drag.pieceId);
        if (piece && piece.rotatable) {
          const delta = (drag.shiftKey || e.shiftKey) ? -1 : 1;
          game.rotatePiece(piece.id, delta);
        }
      }

      updateCursor(cell);
    }

    function onPointerCancel() {
      store.state.drag = null;
      store.state.ghostPreview = null;
      canvas.style.cursor = "default";
    }

    function onContextMenu(e) {
      e.preventDefault();
    }

    function onPointerLeave() {
      store.state.hoverCell = null;
      store.state.ghostPreview = null;
      if (!store.state.drag) canvas.style.cursor = "default";
    }

    function onWheel(e) {
      const st = store.state;
      if (!isActivePlay() || st.paused || st.levelWon) return;
      const pt = getCanvasPoint(e);
      const cell = renderer.screenToCell(pt.x, pt.y);
      const hovered = findPieceAt(cell);
      const targetId = (hovered && hovered.rotatable) ? hovered.id : st.selectedPieceId;
      if (!targetId) return;
      const p = st.pieces.find((item) => item.id === targetId && item.rotatable);
      if (!p) return;
      e.preventDefault();
      st.selectedPieceId = p.id;
      const delta = e.deltaY > 0 ? 1 : -1;
      game.rotatePiece(p.id, delta);
    }

    function tagCheck(e) {
      const tag = e.target && e.target.tagName;
      return tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT";
    }

    function onKeyDown(e) {
      const st = store.state;
      const key = e.key.toLowerCase();

      if (key === "m" && !e.ctrlKey && !e.metaKey) {
        game.toggleMute();
        return;
      }

      if (key === "escape" || (key === "p" && isActivePlay() && tagCheck(e))) {
        if (st.activeModal) {
          if (st.activeModal !== "complete" && st.activeModal !== "failed" && st.activeModal !== "victory" && st.activeModal !== "endlessOver") {
            ui.closeAllModals();
          }
        } else if (isActivePlay()) {
          ui.openModal("pause");
        }
        return;
      }

      // Immediate restart hotkey works even on Pause, Complete, Failed, or Game Over modals
      if (key === "r" && isActivePlay() && tagCheck(e) && !e.ctrlKey && !e.metaKey) {
        if (!st.activeModal || st.activeModal === "pause" || st.activeModal === "complete" || st.activeModal === "failed" || st.activeModal === "endlessOver") {
          e.preventDefault();
          game.resetLevel();
          return;
        }
      }

      if (!isActivePlay() || st.paused) return;

      // Ignore shortcuts when typing in form controls
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        game.undo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        game.redo();
      } else if (key === "r") {
        e.preventDefault();
        game.resetLevel();
      } else if (key === "h") {
        e.preventDefault();
        game.showHint();
      } else if (key === "backspace" || key === "delete") {
        if (st.selectedPieceId) {
          e.preventDefault();
          game.reclaimSelected();
        }
      } else if (/^[1-9]$/.test(key)) {
        const list = st.pieces.filter((p) => p.rotatable || p.movable);
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < list.length) {
          e.preventDefault();
          st.selectedPieceId = list[idx].id;
          game.onNodeSelected && game.onNodeSelected(list[idx]);
          ui.syncHUD();
        }
      } else if (key === "tab" || key === "arrowright" || key === "arrowleft" || key === "arrowup" || key === "arrowdown") {
        e.preventDefault();
        const step = (key === "arrowleft" || key === "arrowup" || e.shiftKey) ? -1 : 1;
        game.cycleNode(step);
      } else if (key === "q" || key === "[") {
        if (st.selectedPieceId) {
          e.preventDefault();
          game.rotatePiece(st.selectedPieceId, -1);
        }
      } else if (key === "e" || key === "]" || (key === " " && tag !== "BUTTON")) {
        if (st.selectedPieceId) {
          e.preventDefault();
          game.rotatePiece(st.selectedPieceId, 1);
        }
      }
    }

    function attach() {
      if (attached) return;
      attached = true;
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
      canvas.addEventListener("pointerleave", onPointerLeave);
      canvas.addEventListener("contextmenu", onContextMenu);
      canvas.addEventListener("wheel", onWheel, { passive: false });
      root.addEventListener("keydown", onKeyDown);
    }

    function detach() {
      if (!attached) return;
      attached = false;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("wheel", onWheel);
      root.removeEventListener("keydown", onKeyDown);
    }

    return { attach, detach };
  }

  CC.Input = { createInput };
})(window);
