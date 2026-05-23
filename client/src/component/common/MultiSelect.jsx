import Select from "react-select";

export default function MultiSelect({ value = [], onChange, options = [] }) {
  // Normalize options: if array of strings, map to [{ value, label }]
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === "string") {
      return { value: opt, label: opt };
    }
    return opt;
  });

  // Normalize value: array of strings to [{ value, label }]
  const normalizedValue = (Array.isArray(value) ? value : [value])
    .map((val) => {
      if (typeof val === "string") {
        return { value: val, label: val };
      }
      return val;
    })
    .filter((val) => val && val.value);
  const handleChange = (selected) => {
    if (!onChange) return;
    const values = selected ? selected.map((opt) => opt.value) : [];
    onChange(values);
  };

  return (
    <div className="w-64 max-w-xs text-sm">
      <Select
        isMulti
        name="Category"
        value={normalizedValue}
        onChange={handleChange}
        options={normalizedOptions}
        hideSelectedOptions={false}
        closeMenuOnSelect={false}
        placeholder="Select Categories"
        styles={{
          control: (base, state) => ({
            ...base,
            backgroundColor: "#1e2b4a",
            borderColor: state.isFocused ? "#00d9ff" : "#334155",
            boxShadow: "none",
            minHeight: "38px",
            borderRadius: "8px",
            color: "white",
            cursor: "pointer",
          }),
          menu: (base) => ({
            ...base,
            backgroundColor: "#1e2b4a",
            borderRadius: "8px",
            overflow: "hidden",
            zIndex: 9999,
          }),
          option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected
              ? "#00d9ff"
              : state.isFocused
              ? "#2d3d63"
              : "#1e2b4a",
            color: state.isSelected ? "#0f172a" : "white",
            cursor: "pointer",
            ":active": {
              backgroundColor: "#00d9ff",
              color: "#0f172a",
            },
          }),
          singleValue: (base) => ({
            ...base,
            color: "white",
          }),
          placeholder: (base) => ({
            ...base,
            color: "#cbd5e1",
          }),
          input: (base) => ({
            ...base,
            color: "white",
          }),
          multiValue: (base) => ({
            ...base,
            backgroundColor: "#0f172a",
            borderRadius: "6px",
          }),
          multiValueLabel: (base) => ({
            ...base,
            color: "#00d9ff",
          }),
          multiValueRemove: (base) => ({
            ...base,
            color: "#00d9ff",
            cursor: "pointer",
            ":hover": {
              backgroundColor: "#ef4444",
              color: "white",
            },
          }),
          dropdownIndicator: (base) => ({
            ...base,
            color: "#cbd5e1",
          }),
          indicatorSeparator: () => ({
            display: "none",
          }),
        }}
      />
    </div>
  );
}