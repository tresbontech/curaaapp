import { useForm } from 'react-hook-form'
import { Input, Select } from '../ui/Input'
import { Button } from '../ui/Button'

export function FilterBar({ onSearch, loading }) {
  const { register, handleSubmit, reset } = useForm()

  function onSubmit(data) {
    const filters = {}
    if (data.city?.trim()) filters.city = data.city.trim()
    if (data.minRent) filters.minRent = data.minRent
    if (data.maxRent) filters.maxRent = data.maxRent
    if (data.bedrooms) filters.bedrooms = data.bedrooms
    onSearch(filters)
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-4 md:flex-row md:items-end"
    >
      <div className="flex-1 min-w-0">
        <Input
          label="City"
          placeholder="e.g. Austin"
          {...register('city')}
        />
      </div>
      <div className="w-full md:w-32">
        <Input
          label="Min rent"
          type="number"
          placeholder="$0"
          min={0}
          {...register('minRent')}
        />
      </div>
      <div className="w-full md:w-32">
        <Input
          label="Max rent"
          type="number"
          placeholder="Any"
          min={0}
          {...register('maxRent')}
        />
      </div>
      <div className="w-full md:w-32">
        <Select label="Bedrooms" {...register('bedrooms')}>
          <option value="">Any</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4+</option>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" loading={loading}>
          Search
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => { reset(); onSearch({}) }}
        >
          Clear
        </Button>
      </div>
    </form>
  )
}
