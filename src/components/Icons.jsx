import React from 'react';
import { MdPerson, MdApartment, MdLocalHospital, MdScience, MdAdminPanelSettings, MdEventAvailable, MdMedicalServices, MdShare, MdHeadsetMic, MdAddCircleOutline, MdEdit, MdDeleteOutline } from 'react-icons/md';

export function ContactIcon({ className = '', size = 20, ...props }) {
  return <MdPerson className={className} size={size} {...props} />;
}

export function AppointmentIcon({ className = '', size = 20, ...props }) {
  return <MdEventAvailable className={className} size={size} {...props} />;
}

export function DoctorIcon({ className = '', size = 20, ...props }) {
  return <MdMedicalServices className={className} size={size} {...props} />;
}

export function ReferrerIcon({ className = '', size = 20, ...props }) {
  return <MdShare className={className} size={size} {...props} />;
}

export function ReceptionistIcon({ className = '', size = 20, ...props }) {
  return <MdHeadsetMic className={className} size={size} {...props} />;
}

export function CenterIcon({ className = '', size = 20, ...props }) {
  return <MdApartment className={className} size={size} {...props} />;
}

export function RadiologyIcon({ className = '', size = 20, ...props }) {
  return <MdLocalHospital className={className} size={size} {...props} />;
}

export function PathologyIcon({ className = '', size = 20, ...props }) {
  return <MdScience className={className} size={size} {...props} />;
}

export function AdminIcon({ className = '', size = 20, ...props }) {
  return <MdAdminPanelSettings className={className} size={size} {...props} />;
}

export function CreateIcon({ className = '', size = 20, ...props }) {
  return <MdAddCircleOutline className={className} size={size} {...props} />;
}

export function EditIcon({ className = '', size = 20, ...props }) {
  return <MdEdit className={className} size={size} {...props} />;
}

export function DeleteIcon({ className = '', size = 20, ...props }) {
  return <MdDeleteOutline className={className} size={size} {...props} />;
}

export default {
  ContactIcon,
  CenterIcon,
  RadiologyIcon,
  PathologyIcon,
  AdminIcon,
  AppointmentIcon,
  DoctorIcon,
  ReferrerIcon,
  ReceptionistIcon,
  CreateIcon,
  EditIcon,
  DeleteIcon,
};
