import { Modal } from '../../../components/ui/index.js';

export default function ProgramModal({ program, schoolName, onClose, onEnquire }) {
  return (
    <Modal open={Boolean(program)} onClose={onClose} labelledBy="program-modal-title">
      {program && (
        <>
          <p className="modal-school">{schoolName}</p>
          <h3 id="program-modal-title">{program.n}</h3>
          <div className="modal-meta">
            <span className="modal-badge">{program.l}</span>
            {program.i && <span className="modal-badge accent">Intake {program.i}</span>}
            <span className="modal-badge">Admissions 2026-27</span>
          </div>
          <p className="modal-desc">{program.d}</p>
          <button type="button" className="btn btn-primary" onClick={() => onEnquire(program)}>
            Enquire about this programme
          </button>
        </>
      )}
    </Modal>
  );
}
