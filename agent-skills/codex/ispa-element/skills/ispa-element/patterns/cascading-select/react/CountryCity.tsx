// Two dependent selects. The second is emptied when the first changes and shows only the newest answer.
import { IButton, ISelect } from '@ispa-tech/element-react'
import { useEffect, useId, useRef, useState } from 'react'

type Option = { value: string; label: string }
type Props = {
  countries: () => Promise<Option[]>
  cities: (country: string, signal: AbortSignal) => Promise<Option[]>
}

export default function CountryCity({ countries, cities }: Props) {
  const id = useId()
  const [countryList, setCountryList] = useState<Option[]>([])
  const [countriesState, setCountriesState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [country, setCountry] = useState<string | null>(null)
  const [cityList, setCityList] = useState<Option[]>([])
  const [citiesState, setCitiesState] = useState<'idle' | 'loading' | 'failed' | 'ready'>('idle')
  const [city, setCity] = useState<string | null>(null)
  const countryField = useRef<HTMLInputElement>(null)
  const cityField = useRef<HTMLInputElement>(null)
  /** The field to focus once its list is back: the Retry button goes away. */
  const focusAfter = useRef<'country' | 'city'>(undefined)
  const request = useRef(0)
  const controller = useRef<AbortController>(undefined)

  async function loadCountries() {
    setCountriesState('loading')
    try {
      setCountryList(await countries())
      setCountriesState('ready')
    } catch {
      setCountriesState('failed')
    }
  }

  async function loadCities(of: string | null) {
    const mine = ++request.current
    controller.current?.abort()
    controller.current = new AbortController()
    setCityList([])
    if (of === null) return setCitiesState('idle')
    setCitiesState('loading')
    try {
      const answer = await cities(of, controller.current.signal)
      // The person may have chosen another country meanwhile.
      if (mine !== request.current) return
      setCityList(answer)
      setCitiesState('ready')
    } catch {
      if (mine === request.current) setCitiesState('failed')
    }
  }

  useEffect(() => {
    void loadCountries()
    return () => controller.current?.abort()
  }, [countries])

  useEffect(() => {
    const field = focusAfter.current
    if (!field || (field === 'country' ? countriesState : citiesState) === 'loading') return
    focusAfter.current = undefined
    ;(field === 'country' ? countryField : cityField).current?.focus()
  }, [countriesState, citiesState])

  function chooseCountry(next: string | undefined) {
    setCountry(next ?? null)
    setCity(null)
    void loadCities(next ?? null)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-country`} className="text-sm">
          Country
        </label>
        <ISelect
          id={`${id}-country`}
          ref={countryField}
          value={country}
          options={countryList}
          loading={countriesState === 'loading'}
          allowClear
          placeholder="Choose a country"
          onChange={chooseCountry}
        />
        {countriesState === 'failed' && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-danger-ink">
              The countries did not load.
            </p>
            <IButton
              size="sm"
              onClick={() => {
                focusAfter.current = 'country'
                void loadCountries()
              }}
            >
              Retry countries
            </IButton>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-city`} className="text-sm">
          City
        </label>
        <ISelect
          id={`${id}-city`}
          ref={cityField}
          value={city}
          options={cityList}
          disabled={country === null}
          loading={citiesState === 'loading'}
          emptyText={citiesState === 'loading' ? 'Loading' : 'No cities'}
          placeholder={country === null ? 'Choose a country first' : 'Choose a city'}
          onChange={(next) => setCity(next ?? null)}
        />
        {citiesState === 'failed' && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-danger-ink">
              The cities did not load.
            </p>
            <IButton
              size="sm"
              onClick={() => {
                focusAfter.current = 'city'
                void loadCities(country)
              }}
            >
              Retry cities
            </IButton>
          </div>
        )}
      </div>
      <p role="status" className="text-sm text-ink-muted">
        {citiesState === 'loading' ? 'Loading cities' : city ? `Chosen: ${cityList.find((c) => c.value === city)?.label}` : 'No city chosen'}
      </p>
    </div>
  )
}
