import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Modal from '../../../components/ui/Modal/Modal';
import TicketForm from './TicketForm';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import { useCreateTicket } from '../hooks/useTickets';
import { finalizeTicketCreation } from '../utils/postCreateTicket';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCan } from '../../../hooks/useCan';

export default function CreateTicketModal({ isOpen, onClose, onSuccess }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoading: isAuthLoading } = useAuth();
  const canCreate = useCan('ticket_creation');
  const createMutation = useCreateTicket();
  const [isDirty, setIsDirty] = useState(false);

  if (!isOpen) return null;
  if (!isAuthLoading && (!user || !canCreate)) return null;

  const handleRequestClose = () => {
    if (isDirty) {
      const confirmDiscard = window.confirm('Discard unsaved changes? Your changes will be lost.');
      if (!confirmDiscard) return;
    }
    onClose();
  };

  const handleSubmit = async (formData, meta = {}) => {
    const created = await createMutation.mutateAsync(formData);
    const { destination, toast } = await finalizeTicketCreation({
      created,
      meta,
      user,
      queryClient,
    });
    if (onSuccess) onSuccess(toast.message, toast.type);
    onClose();
    navigate(destination, { state: { toast } });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleRequestClose}
      title="Create ticket"
      description="Log a customer request and route it to the right team. Fields marked * are required."
      size="xl"
    >
      {isAuthLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 16px' }}>
          <Spinner size="md" label="Loading permissions..." />
        </div>
      ) : (
        <TicketForm
          mode="create"
          onSubmit={handleSubmit}
          onCancel={handleRequestClose}
          isSubmitting={createMutation.isPending}
          onDirtyChange={setIsDirty}
        />
      )}
    </Modal>
  );
}
