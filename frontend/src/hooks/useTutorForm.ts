import { useState, useCallback } from 'react';
import { Client } from '@vetcare/shared';
import { ClientWithPets } from '../types/index';
import {
  formatCpfBR,
  formatPhoneBR,
  isValidCpfLength,
  isValidPhoneBR,
} from '../utils/masks';

export function useTutorForm(
  onSuccess: (saved: ClientWithPets, isEdit: boolean) => void,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientWithPets | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openModal = useCallback(() => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setCpf('');
    setError(null);
    setIsOpen(true);
  }, []);

  const openForEdit = useCallback((client: ClientWithPets) => {
    setEditingClient(client);
    setName(client.name || '');
    setPhone(formatPhoneBR(client.phone || ''));
    setEmail(client.email || '');
    setCpf(formatCpfBR(client.cpf || ''));
    setError(null);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setEditingClient(null);
  }, []);

  const submit = useCallback(
    async (
      addClientFn: (data: {
        name: string;
        phone: string;
        email: string;
        cpf?: string;
      }) => Promise<ClientWithPets>,
      editClientFn?: (
        id: string,
        data: Partial<Omit<Client, 'id' | 'createdAt'>>,
      ) => Promise<Client>,
    ) => {
      if (!isValidPhoneBR(phone)) {
        setError('Informe um telefone válido com DDD (ex: (11) 98765-4321).');
        return;
      }
      if (cpf.trim() && !isValidCpfLength(cpf)) {
        setError('O CPF deve conter exatamente 11 números (ex: 000.000.000-00).');
        return;
      }

      setSubmitting(true);
      setError(null);
      try {
        if (editingClient && editClientFn) {
          const updated = await editClientFn(editingClient.id, {
            name,
            phone,
            email,
            cpf,
          });
          onSuccess({ ...editingClient, ...updated }, true);
        } else {
          const created = await addClientFn({ name, phone, email, cpf });
          onSuccess(created, false);
        }
        closeModal();
      } catch (err: any) {
        setError(err.message || 'Erro ao salvar tutor');
      } finally {
        setSubmitting(false);
      }
    },
    [editingClient, name, phone, email, cpf, onSuccess, closeModal],
  );

  return {
    isOpen,
    editingClient,
    openModal,
    openForEdit,
    closeModal,
    name,
    setName,
    phone,
    setPhone,
    email,
    setEmail,
    cpf,
    setCpf,
    submitting,
    error,
    submit,
  };
}
