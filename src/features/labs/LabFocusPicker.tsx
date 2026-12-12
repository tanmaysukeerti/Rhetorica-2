import React from 'react';
import type { GoalId } from '../learning/model';
import { LAB_FOCUS } from './focus';

export default function LabFocusPicker({ value, onChange, choices = Object.keys(LAB_FOCUS) as GoalId[] }: { value?: GoalId; onChange: (goal: GoalId) => void; choices?: GoalId[] }) {
  return <fieldset className="labs-options">
    <legend>What do you want to work on?</legend>
    {choices.map(id => <label key={id} className="labs-check"><input type="radio" name="labs-focus" checked={id === value} onChange={() => onChange(id)} />{LAB_FOCUS[id].label}</label>)}
  </fieldset>;
}
