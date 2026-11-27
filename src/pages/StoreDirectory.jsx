// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next"
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Unavailable."
// [GenAI Use] Context: "The original directory, its StoreCard, and the shared sample catalog."
// [GenAI Use] Changes made/location: "The directory now imports the same records as the homepage and detail route."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Read the shared catalog in the store directory."
// [GenAI Use] LLM Response Start
import { sampleStores } from '../api/stores.js'
// [GenAI Use] LLM Response End
import StoreCard from '../components/StoreCard.jsx'

function StoreDirectory() {
  return (
    <section>
      <h1>Store Directory</h1>
      <ul>
        {sampleStores.map((store) => (
          <StoreCard key={store.id} store={store} />
        ))}
      </ul>
    </section>
  )
} export default StoreDirectory
