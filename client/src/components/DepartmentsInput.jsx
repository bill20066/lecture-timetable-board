// Department typeahead: the user types, matching official UNN departments
// pop up as suggestions, and only a listed department can end up in the box.
// The value handed to the parent is always a canonical department name (or '').
import { useEffect, useMemo, useRef, useState } from 'react';
import { departments as fetchDepartments } from '../services/api';

// Fetched once per page load, shared by every input on the page.
let cachedData = null;
let cachedPromise = null;
function loadDepartments() {
  if (!cachedPromise) {
    cachedPromise = fetchDepartments().then((d) => {
      cachedData = d;
      return d;
    });
  }
  return cachedPromise;
}

const normalize = (s) => String(s || '').toLowerCase().replace(/[.&]/g, ' ').replace(/\s+/g, ' ').trim();

export default function DepartmentsInput({ id, value, onChange, placeholder }) {
  const [all, setAll] = useState([]);
  const [facultyOf, setFacultyOf] = useState({});
  const [text, setText] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    loadDepartments()
      .then((d) => {
        setAll(d.all);
        const map = {};
        for (const f of d.faculties) {
          for (const dep of f.departments) map[dep] = f.faculty;
        }
        setFacultyOf(map);
      })
      .catch(() => { /* offline: typing still works, server validates on submit */ });
  }, []);

  // Keep the box in sync when the parent resets the form (value -> '').
  useEffect(() => {
    setText(value || '');
  }, [value]);

  // What the user sees as they type.
  const suggestions = useMemo(() => {
    const q = normalize(text);
    if (!q) return [];
    return all.filter((d) => normalize(d).includes(q)).slice(0, 8);
  }, [text, all]);

  function select(department) {
    setText(department);
    onChange(department);
    setOpen(false);
    setHighlight(0);
  }

  function handleBlur(event) {
    // Ignore blurs into our own suggestion box (clicks land there first).
    if (boxRef.current && boxRef.current.contains(event.relatedTarget)) return;

    // If the typed text is not exactly a listed department, revert.
    // This is what stops the student inventing a department.
    const match = all.find((d) => normalize(d) === normalize(text));
    if (match) {
      if (match !== text) select(match);
    } else {
      setText(value || '');
      setOpen(false);
    }
  }

  function handleKeyDown(event) {
    if (!open || suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      select(suggestions[highlight]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="typeahead" ref={boxRef}>
      <label htmlFor={id}>Department</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        placeholder={placeholder || 'Start typing, e.g. Computer...'}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setHighlight(0);
          // Clear the chosen value while typing; it is re-set on selection.
          onChange('');
        }}
        onFocus={() => setOpen(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={id + '-list'}
        aria-autocomplete="list"
      />
      {open && suggestions.length > 0 && (
        <ul className="typeahead-list" id={id + '-list'} role="listbox">
          {suggestions.map((d, index) => (
            <li
              key={d}
              role="option"
              aria-selected={d === value}
              className={index === highlight ? 'typeahead-item is-active' : 'typeahead-item'}
              onMouseDown={(e) => { e.preventDefault(); select(d); }}
            >
              {d}
              {facultyOf[d] ? <span className="typeahead-faculty">{facultyOf[d]} Faculty</span> : null}
            </li>
          ))}
        </ul>
      )}
      {open && text.trim() && suggestions.length === 0 && all.length > 0 && (
        <div className="typeahead-empty">No department matches &quot;{text}&quot;. Choose one from the list.</div>
      )}
    </div>
  );
}
